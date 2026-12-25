-- Yalnızca okur, hiçbir şeyi değiştirmez.
-- Migration'lar ve seed'den sonra çalıştır; bütün satırların sonucu "TAMAM" olmalı.
with expected_tables (name) as (
  values ('categories'), ('products'), ('cafe_tables'), ('orders'),
    ('order_items'), ('ratings'), ('product_ratings'), ('login_attempts')
),
expected_functions (name) as (
  values ('place_order'), ('submit_rating'), ('reserve_login_attempt'),
    ('product_rating_summary'), ('cafe_rating_summary')
),
tables as (
  select e.name, c.oid, c.relrowsecurity
  from expected_tables e
  left join pg_class c
    on c.relname = e.name and c.relnamespace = 'public'::regnamespace
),
functions as (
  select e.name, p.oid, p.prosecdef, p.proconfig
  from expected_functions e
  left join pg_proc p
    on p.proname = e.name and p.pronamespace = 'public'::regnamespace
),
checks (sira, kontrol, tamam, ayrinti) as (
  select 1, 'Tablolar var', bool_and(oid is not null),
    string_agg(name, ', ') filter (where oid is null)
  from tables
  union all
  select 2, 'RLS açık', bool_and(coalesce(relrowsecurity, false)),
    string_agg(name, ', ') filter (where not coalesce(relrowsecurity, false))
  from tables
  union all
  select 3, 'Politika yok', count(*) = 0, string_agg(tablename || '.' || policyname, ', ')
  from pg_policies where schemaname = 'public'
  union all
  select 4, 'anon ve authenticated tablolara erişemez', count(*) = 0,
    string_agg(distinct r.role || ' ' || t.name, ', ')
  from tables t
  cross join (values ('anon'), ('authenticated')) r (role)
  where has_table_privilege(
    r.role, t.oid, 'select, insert, update, delete, truncate, references, trigger'
  )
  union all
  select 5, 'service_role tabloları okuyup yazabilir',
    count(*) = 0, string_agg(distinct t.name || ' ' || p.privilege, ', ')
  from tables t
  cross join (values ('select'), ('insert'), ('update'), ('delete')) p (privilege)
  where not coalesce(has_table_privilege('service_role', t.oid, p.privilege), false)
  union all
  select 6, 'Fonksiyonlar var, invoker ve search_path boş',
    bool_and(oid is not null and not prosecdef and proconfig @> array['search_path=""']),
    string_agg(name, ', ') filter (
      where (oid is not null and not prosecdef and proconfig @> array['search_path=""'])
        is not true
    )
  from functions
  union all
  select 7, 'Fonksiyonları yalnızca service_role çalıştırır', count(*) = 0,
    string_agg(f.name || ' ' || r.role, ', ')
  from functions f
  cross join (values ('anon', false), ('authenticated', false), ('service_role', true)) r (role, allowed)
  where has_function_privilege(r.role, f.oid, 'execute') is distinct from r.allowed
  union all
  select 8, 'Masa: 40, hepsi açık', count(*) = 40 and bool_and(is_active), count(*)::text
  from public.cafe_tables
  union all
  select 9, 'Kategori: 5', count(*) = 5, count(*)::text from public.categories
  union all
  select 10, 'Ürün: 23', count(*) = 23, count(*)::text from public.products
  union all
  select 11, 'Sipariş: 0', count(*) = 0, count(*)::text from public.orders
  union all
  select 12, 'Ürün fotoğrafı sütunu var', count(*) = 1, null
  from information_schema.columns
  where table_schema = 'public' and table_name = 'products' and column_name = 'image_path'
  union all
  select 13, 'Fotoğraf kovası var ve kapalı', count(*) = 1 and not bool_or(public), null
  from storage.buckets where id = 'urun-fotograflari'
)
select kontrol, case when tamam then 'TAMAM' else 'HATA' end as sonuc, ayrinti
from checks
order by sira;
