-- Run this script in Supabase Dashboard > SQL Editor for Innovax.
-- Listings are immediately public after submission. Sellers explicitly consent
-- to publishing their phone number on the listing form.

create table if not exists public.classified_listings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  title text not null check (char_length(trim(title)) between 5 and 100),
  category text not null check (category in ('product','car','land','other')),
  description text not null check (char_length(trim(description)) between 10 and 700),
  price numeric(12,0) not null check (price between 1 and 999999999),
  city text not null check (char_length(trim(city)) between 2 and 80),
  phone text not null check (phone ~ '^[0-9+]{7,16}$'),
  image_urls text[] not null check (cardinality(image_urls) between 1 and 5),
  active boolean not null default true
);

alter table public.classified_listings enable row level security;
revoke all on public.classified_listings from public, anon, authenticated;
grant select on public.classified_listings to anon, authenticated;
grant insert (title,category,description,price,city,phone,image_urls,active)
  on public.classified_listings to anon, authenticated;

drop policy if exists "Anyone can view active classified ads" on public.classified_listings;
create policy "Anyone can view active classified ads"
  on public.classified_listings for select to anon, authenticated
  using (active = true);

drop policy if exists "Anyone can publish a classified ad" on public.classified_listings;
create policy "Anyone can publish a classified ad"
  on public.classified_listings for insert to anon, authenticated
  with check (
    active = true
    and char_length(trim(title)) between 5 and 100
    and category in ('product','car','land','other')
    and char_length(trim(description)) between 10 and 700
    and price between 1 and 999999999
    and char_length(trim(city)) between 2 and 80
    and phone ~ '^[0-9+]{7,16}$'
    and cardinality(image_urls) between 1 and 5
  );

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('classified-images','classified-images',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=5242880,
  allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists "Public can view classified photos" on storage.objects;
create policy "Public can view classified photos" on storage.objects
  for select to anon, authenticated using (bucket_id='classified-images');

drop policy if exists "Anyone can upload classified photos" on storage.objects;
create policy "Anyone can upload classified photos" on storage.objects
  for insert to anon, authenticated with check (bucket_id='classified-images');

-- To hide a listing, run:
-- update public.classified_listings set active=false where id='LISTING_UUID';
-- To remove a listing and its photos, delete its row then remove the files
-- from Storage > classified-images in the Supabase Dashboard.
