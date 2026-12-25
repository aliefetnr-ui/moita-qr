-- Moita QR menü: tablolar, index'ler, RLS ve yetkiler.
-- Tek işlem halinde çalışır; aynı adda bir tablo varsa durur ve hiçbir şey değişmez.
begin;

create table public.categories (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_tr text not null check (char_length(name_tr) between 1 and 120),
  name_en text not null default '' check (char_length(name_en) <= 120),
  name_ru text not null default '' check (char_length(name_ru) <= 120),
  sort integer not null default 0 check (sort between 0 and 100000)
);

create table public.products (
  id bigint generated always as identity primary key,
  category_id bigint not null references public.categories (id) on delete restrict,
  name_tr text not null check (char_length(name_tr) between 1 and 120),
  name_en text not null default '' check (char_length(name_en) <= 120),
  name_ru text not null default '' check (char_length(name_ru) <= 120),
  desc_tr text not null default '' check (char_length(desc_tr) <= 300),
  desc_en text not null default '' check (char_length(desc_en) <= 300),
  desc_ru text not null default '' check (char_length(desc_ru) <= 300),
  price_kurus integer not null check (price_kurus between 0 and 1000000),
  is_available boolean not null default true,
  sort integer not null default 0 check (sort between 0 and 100000)
);
create index products_category_id_idx on public.products (category_id);

create table public.cafe_tables (
  id bigint generated always as identity primary key,
  number integer not null unique check (number between 1 and 200),
  -- 64 bit rastgele, 16 hex karakter
  token text not null unique
    default left(encode(sha256(convert_to(gen_random_uuid()::text, 'UTF8')), 'hex'), 16)
    check (token ~ '^[0-9a-f]{16}$'),
  is_active boolean not null default true
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no bigint generated always as identity unique,
  table_id bigint not null references public.cafe_tables (id) on delete restrict,
  status text not null default 'new'
    check (status in ('new', 'preparing', 'ready', 'served', 'cancelled')),
  note text not null default '' check (char_length(note) <= 300),
  total_kurus integer not null check (total_kurus >= 0),
  lang text not null default 'tr' check (lang in ('tr', 'en', 'ru')),
  client_key uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Çift gönderimi önler; table_id için index görevi de görür.
  unique (table_id, client_key)
);
create index orders_active_idx on public.orders (order_no)
  where status in ('new', 'preparing', 'ready');
create index orders_closed_idx on public.orders (updated_at desc)
  where status in ('served', 'cancelled');

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id bigint references public.products (id) on delete set null,
  name_snapshot text not null,
  unit_price_kurus integer not null check (unit_price_kurus >= 0),
  qty integer not null check (qty between 1 and 20)
);
create index order_items_order_id_idx on public.order_items (order_id);
create index order_items_product_id_idx on public.order_items (product_id);

create table public.ratings (
  id bigint generated always as identity primary key,
  order_id uuid not null unique references public.orders (id) on delete cascade,
  table_id bigint not null references public.cafe_tables (id) on delete restrict,
  cafe_score integer not null check (cafe_score between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 1000),
  created_at timestamptz not null default now()
);
create index ratings_table_id_idx on public.ratings (table_id);

create table public.product_ratings (
  id bigint generated always as identity primary key,
  rating_id bigint not null references public.ratings (id) on delete cascade,
  product_id bigint not null references public.products (id) on delete cascade,
  score integer not null check (score between 1 and 5),
  unique (rating_id, product_id)
);
create index product_ratings_product_id_idx on public.product_ratings (product_id);

create table public.login_attempts (
  id bigint generated always as identity primary key,
  ip text not null check (char_length(ip) <= 45),
  created_at timestamptz not null default now()
);
create index login_attempts_ip_created_at_idx
  on public.login_attempts (ip, created_at);

create function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- RLS açık ve politika yok: tarayıcı veritabanına hiç doğrudan bağlanmaz.
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.cafe_tables enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.ratings enable row level security;
alter table public.product_ratings enable row level security;
alter table public.login_attempts enable row level security;

revoke all on table
  public.categories, public.products, public.cafe_tables, public.orders,
  public.order_items, public.ratings, public.product_ratings, public.login_attempts
from public, anon, authenticated, service_role;

revoke all on sequence
  public.categories_id_seq, public.products_id_seq, public.cafe_tables_id_seq,
  public.orders_order_no_seq, public.order_items_id_seq, public.ratings_id_seq,
  public.product_ratings_id_seq, public.login_attempts_id_seq
from public, anon, authenticated;

grant select, insert, update, delete on table
  public.categories, public.products, public.cafe_tables, public.orders,
  public.order_items, public.ratings, public.product_ratings, public.login_attempts
to service_role;

revoke all on function public.set_updated_at() from public, anon, authenticated;

commit;
