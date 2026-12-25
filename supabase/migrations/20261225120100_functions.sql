-- Moita QR menü: veritabanı fonksiyonları. Hepsini yalnızca service_role çalıştırabilir.
-- Beklenen hatalar mesaj olarak uygulamadaki hata kodunu taşır (ör. EMPTY_ORDER).
begin;

create function public.place_order(
  p_token text,
  p_items jsonb,
  p_note text,
  p_lang text,
  p_client_key uuid
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_table_id bigint;
  v_order_id uuid;
  v_lines jsonb;
  v_total integer;
begin
  -- Satır kilidi aynı masanın eşzamanlı siparişlerini sıraya sokar;
  -- açık sipariş sınırı ve çift gönderim kontrolü yarışa düşmez.
  select t.id into v_table_id
  from public.cafe_tables t
  where t.token = p_token and t.is_active
  for no key update;
  if v_table_id is null then
    raise exception 'INVALID_TABLE';
  end if;

  select o.id into v_order_id
  from public.orders o
  where o.table_id = v_table_id and o.client_key = p_client_key;
  if v_order_id is not null then
    return v_order_id;
  end if;

  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) > 30 then
    raise exception 'INVALID_INPUT';
  end if;

  if (
    select count(*) from public.orders o
    where o.table_id = v_table_id and o.status in ('new', 'preparing')
  ) >= 5 then
    raise exception 'TOO_MANY_OPEN_ORDERS';
  end if;

  -- Ad ve fiyat tek sorguda okunur; toplam ile satırlar farklı fiyat görmez.
  select
    jsonb_agg(
      jsonb_build_object(
        'product_id', p.id, 'name', p.name_tr, 'price', p.price_kurus, 'qty', l.qty
      )
      order by l.position
    ),
    sum(p.price_kurus * l.qty)
  into v_lines, v_total
  from (
    select
      (item.value ->> 'productId')::bigint as product_id,
      sum((item.value ->> 'qty')::integer) as qty,
      min(item.ordinality) as position
    from jsonb_array_elements(p_items) with ordinality as item
    group by 1
  ) l
  join public.products p on p.id = l.product_id and p.is_available;
  if v_lines is null then
    raise exception 'EMPTY_ORDER';
  end if;

  insert into public.orders (table_id, note, total_kurus, lang, client_key)
  values (v_table_id, coalesce(p_note, ''), v_total, p_lang, p_client_key)
  returning id into v_order_id;

  -- Adet sınırını (1-20) tablodaki check denetler.
  insert into public.order_items (order_id, product_id, name_snapshot, unit_price_kurus, qty)
  select
    v_order_id,
    (line.value ->> 'product_id')::bigint,
    line.value ->> 'name',
    (line.value ->> 'price')::integer,
    (line.value ->> 'qty')::integer
  from jsonb_array_elements(v_lines) with ordinality as line
  order by line.ordinality;

  return v_order_id;
end;
$$;

create function public.submit_rating(
  p_token text,
  p_order_id uuid,
  p_cafe_score integer,
  p_comment text,
  p_products jsonb
)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_table_id bigint;
  v_status text;
  v_rating_id bigint;
begin
  select o.table_id, o.status into v_table_id, v_status
  from public.orders o
  join public.cafe_tables t on t.id = o.table_id
  where o.id = p_order_id and t.token = p_token and t.is_active
  for share of o;
  if v_table_id is null then
    raise exception 'NOT_FOUND';
  end if;
  if v_status not in ('ready', 'served') then
    raise exception 'NOT_RATEABLE';
  end if;

  insert into public.ratings (order_id, table_id, cafe_score, comment)
  values (p_order_id, v_table_id, p_cafe_score, coalesce(p_comment, ''))
  on conflict (order_id) do nothing
  returning id into v_rating_id;
  if v_rating_id is null then
    raise exception 'ALREADY_RATED';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_products) as item
    where not exists (
      select 1 from public.order_items i
      where i.order_id = p_order_id
        and i.product_id = (item.value ->> 'productId')::bigint
    )
  ) then
    raise exception 'INVALID_INPUT';
  end if;

  insert into public.product_ratings (rating_id, product_id, score)
  select
    v_rating_id,
    (item.value ->> 'productId')::bigint,
    (item.value ->> 'score')::integer
  from jsonb_array_elements(p_products) as item;

  return v_rating_id;
end;
$$;

create function public.reserve_login_attempt(p_ip text)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id bigint;
begin
  -- Aynı IP'den eşzamanlı denemeler sınırı aşamasın.
  perform pg_advisory_xact_lock(hashtextextended('login:' || p_ip, 0));

  delete from public.login_attempts
  where created_at < now() - interval '24 hours';

  if (
    select count(*) from public.login_attempts a
    where a.ip = p_ip and a.created_at > now() - interval '10 minutes'
  ) >= 8 then
    return null;
  end if;

  insert into public.login_attempts (ip) values (p_ip) returning id into v_id;
  return v_id;
end;
$$;

create function public.product_rating_summary()
returns table (product_id bigint, average double precision, count bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select r.product_id, avg(r.score)::double precision, count(*)
  from public.product_ratings r
  group by r.product_id;
$$;

create function public.cafe_rating_summary()
returns table (average double precision, count bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select avg(r.cafe_score)::double precision, count(*) from public.ratings r;
$$;

revoke all on function
  public.place_order(text, jsonb, text, text, uuid),
  public.submit_rating(text, uuid, integer, text, jsonb),
  public.reserve_login_attempt(text),
  public.product_rating_summary(),
  public.cafe_rating_summary()
from public, anon, authenticated;

grant execute on function
  public.place_order(text, jsonb, text, text, uuid),
  public.submit_rating(text, uuid, integer, text, jsonb),
  public.reserve_login_attempt(text),
  public.product_rating_summary(),
  public.cafe_rating_summary()
to service_role;

-- Data API yeni tabloları ve fonksiyonları hemen görsün.
notify pgrst, 'reload schema';

commit;
