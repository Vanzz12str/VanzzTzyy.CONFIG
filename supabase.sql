-- Jalankan seluruh SQL ini di Supabase > SQL Editor > New query.
-- 1) Buat tabel owner allowlist dan katalog publik.
create table if not exists public.owner_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 90),
  description text not null default '',
  category text not null check (category in ('ffmax','ff')),
  download_url text not null,
  image_url text,
  image_path text,
  download_count bigint not null default 0 check (download_count >= 0),
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.owner_users enable row level security;
alter table public.products enable row level security;
revoke all on public.owner_users from anon, authenticated;
grant select on public.owner_users to authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

-- Owner dapat memeriksa statusnya sendiri; tidak dapat menambahkan dirinya sendiri dari browser.
create policy "owner can read own allowlist row" on public.owner_users
for select to authenticated using (auth.uid() = user_id);

create policy "public can read published products" on public.products
for select to anon, authenticated using (is_published = true or exists (
  select 1 from public.owner_users o where o.user_id = auth.uid()
));
create policy "only owner can insert products" on public.products
for insert to authenticated with check (exists (
  select 1 from public.owner_users o where o.user_id = auth.uid()
));
create policy "only owner can update products" on public.products
for update to authenticated using (exists (
  select 1 from public.owner_users o where o.user_id = auth.uid()
)) with check (exists (
  select 1 from public.owner_users o where o.user_id = auth.uid()
));
create policy "only owner can delete products" on public.products
for delete to authenticated using (exists (
  select 1 from public.owner_users o where o.user_id = auth.uid()
));

-- Hitung klik tombol link/download. Ini menghitung klik, bukan bukti file selesai diunduh.
create or replace function public.increment_download_count(product_id uuid)
returns void language sql security definer set search_path = public
as $$
  update public.products set download_count = download_count + 1
  where id = product_id and is_published = true;
$$;
grant execute on function public.increment_download_count(uuid) to anon, authenticated;

-- Bucket gambar publik untuk menampilkan sampul.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images','product-images',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- Pengunjung boleh melihat gambar; hanya owner terdaftar yang boleh upload, mengubah, atau menghapus.
create policy "public can view product images" on storage.objects
for select to anon, authenticated using (bucket_id = 'product-images');
create policy "owners can upload product images" on storage.objects
for insert to authenticated with check (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (select 1 from public.owner_users o where o.user_id = auth.uid())
);
create policy "owners can update product images" on storage.objects
for update to authenticated using (
  bucket_id = 'product-images'
  and exists (select 1 from public.owner_users o where o.user_id = auth.uid())
) with check (
  bucket_id = 'product-images'
  and exists (select 1 from public.owner_users o where o.user_id = auth.uid())
);
create policy "owners can delete product images" on storage.objects
for delete to authenticated using (
  bucket_id = 'product-images'
  and exists (select 1 from public.owner_users o where o.user_id = auth.uid())
);

-- Setelah membuat akun owner melalui Authentication > Users, salin UID-nya
-- lalu jalankan perintah ini dengan mengganti UUID contoh:
-- insert into public.owner_users (user_id) values ('GANTI-DENGAN-UID-OWNER');
