-- Ürün fotoğrafları: products.image_path, dosyalar için kapalı bir Storage kovası
-- ve örnek menünün örnek fotoğrafları. Bir kez çalıştırılır; ikinci kez çalıştırılırsa
-- "already exists" hatası verir ve hiçbir şey değişmez.
begin;

-- 'ornek/...' projeyle gelen örnek fotoğraf, diğerleri kovadaki dosyanın adıdır.
alter table public.products
  add column image_path text
  check (image_path ~ '^(ornek/[a-z0-9-]+|[0-9a-f]{24})\.jpg$');

-- Kova kapalıdır; fotoğrafları yalnızca sunucu okur ve yazar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('urun-fotograflari', 'urun-fotograflari', false, 500000, array['image/jpeg'])
on conflict (id) do nothing;

update public.products p
set image_path = v.image_path
from (values
  ('Espresso', 'ornek/espresso.jpg'),
  ('Cortado', 'ornek/cortado.jpg'),
  ('Flat White', 'ornek/flat-white.jpg'),
  ('Cappuccino', 'ornek/cappuccino.jpg'),
  ('Latte', 'ornek/latte.jpg'),
  ('Chemex (2 kişilik)', 'ornek/chemex.jpg'),
  ('Türk kahvesi', 'ornek/turk-kahvesi.jpg'),
  ('Cold Brew', 'ornek/cold-brew.jpg'),
  ('Iced Latte', 'ornek/iced-latte.jpg'),
  ('Iced Americano', 'ornek/iced-americano.jpg'),
  ('Ev yapımı limonata', 'ornek/limonata.jpg'),
  ('Matcha Latte', 'ornek/matcha-latte.jpg')
) as v (name_tr, image_path)
where p.name_tr = v.name_tr;

commit;
