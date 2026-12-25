-- Başlangıç verisi: 40 masa ve örnek menü (fiyatlar kuruş, örnektir).
-- Bir kez çalıştırılır; menü ya da masa zaten varsa durur ve hiçbir şey değişmez.
begin;

do $$
begin
  if exists (select 1 from public.categories) or exists (select 1 from public.cafe_tables) then
    raise exception 'Menü ya da masalar zaten var; seed ikinci kez çalıştırılmadı.';
  end if;
end;
$$;

insert into public.cafe_tables (number)
select n from generate_series(1, 40) as n;

insert into public.categories (slug, name_tr, name_en, name_ru, sort) values
  ('espresso', 'Espresso bazlı', 'Espresso', 'На основе эспрессо', 10),
  ('demleme', 'Demleme', 'Brewed', 'Альтернатива', 20),
  ('soguk', 'Soğuk', 'Cold', 'Холодные напитки', 30),
  ('cay-ve-digerleri', 'Çay ve diğerleri', 'Tea & more', 'Чай и другое', 40),
  ('tatli-ve-atistirmalik', 'Tatlı ve atıştırmalık', 'Sweets & bites', 'Десерты и выпечка', 50);

insert into public.products (
  category_id, sort, price_kurus,
  name_tr, name_en, name_ru,
  desc_tr, desc_en, desc_ru
)
select
  c.id, v.sort, v.price_kurus,
  v.name_tr, v.name_en, v.name_ru,
  v.desc_tr, v.desc_en, v.desc_ru
from (values
  ('espresso', 10, 12000,
    'Espresso', 'Espresso', 'Эспрессо',
    'Tek shot, günün çekirdeği.', 'Single shot, bean of the day.', 'Один шот на зерне дня.'),
  ('espresso', 20, 15000,
    'Americano', 'Americano', 'Американо',
    'Çift shot ve sıcak su.', 'Double shot and hot water.', 'Двойной шот и горячая вода.'),
  ('espresso', 30, 16000,
    'Cortado', 'Cortado', 'Кортадо',
    'Eşit oranda espresso ve süt.', 'Equal parts espresso and milk.', 'Эспрессо и молоко в равных долях.'),
  ('espresso', 40, 18500,
    'Flat White', 'Flat White', 'Флэт уайт',
    'Çift ristretto, ince köpüklü süt.', 'Double ristretto with silky steamed milk.', 'Двойной ристретто и молоко с нежной пенкой.'),
  ('espresso', 50, 18500,
    'Cappuccino', 'Cappuccino', 'Капучино',
    'Espresso, süt ve bol köpük.', 'Espresso, milk and plenty of foam.', 'Эспрессо, молоко и пышная пенка.'),
  ('espresso', 60, 19000,
    'Latte', 'Latte', 'Латте',
    'Yumuşak içimli, bol sütlü.', 'Smooth and milky.', 'Мягкий вкус, много молока.'),
  ('espresso', 70, 21000,
    'Mocha', 'Mocha', 'Мокко',
    'Bitter çikolata, espresso ve süt.', 'Dark chocolate, espresso and milk.', 'Тёмный шоколад, эспрессо и молоко.'),
  ('demleme', 10, 20000,
    'V60', 'V60', 'V60',
    'Tek kökenli çekirdekle filtre demleme.', 'Pour-over with single-origin beans.', 'Фильтр-кофе из моносортового зерна.'),
  ('demleme', 20, 36000,
    'Chemex (2 kişilik)', 'Chemex (for two)', 'Кемекс (на двоих)',
    'Paylaşmak için temiz ve berrak bir demleme.', 'A clean, clear brew to share.', 'Чистый и прозрачный вкус, чтобы разделить на двоих.'),
  ('demleme', 30, 13000,
    'Türk kahvesi', 'Turkish coffee', 'Кофе по-турецки',
    'Közde, yanında lokum ve su.', 'Brewed over embers, served with Turkish delight and water.', 'Сварен на углях, подаётся с лукумом и водой.'),
  ('soguk', 10, 20000,
    'Cold Brew', 'Cold Brew', 'Колд брю',
    '18 saat soğuk demleme.', 'Steeped cold for 18 hours.', 'Холодное заваривание 18 часов.'),
  ('soguk', 20, 20000,
    'Iced Latte', 'Iced Latte', 'Айс латте',
    'Buz, süt ve çift shot.', 'Ice, milk and a double shot.', 'Лёд, молоко и двойной шот.'),
  ('soguk', 30, 16000,
    'Iced Americano', 'Iced Americano', 'Айс американо',
    'Buz üzerine çift shot.', 'Double shot over ice.', 'Двойной шот со льдом.'),
  ('soguk', 40, 22000,
    'Espresso Tonic', 'Espresso Tonic', 'Эспрессо-тоник',
    'Tonik, buz ve portakal kabuğu.', 'Tonic, ice and orange peel.', 'Тоник, лёд и апельсиновая цедра.'),
  ('soguk', 50, 17000,
    'Ev yapımı limonata', 'House lemonade', 'Домашний лимонад',
    'Taze sıkım limon ve nane.', 'Freshly squeezed lemon and mint.', 'Свежевыжатый лимон и мята.'),
  ('cay-ve-digerleri', 10, 6000,
    'Çay', 'Turkish tea', 'Турецкий чай',
    'İnce belli bardakta.', 'Served in a tulip-shaped glass.', 'В традиционном стакане-тюльпане.'),
  ('cay-ve-digerleri', 20, 23000,
    'Matcha Latte', 'Matcha Latte', 'Матча латте',
    'Seremonik matcha ve süt.', 'Ceremonial matcha and milk.', 'Церемониальная матча и молоко.'),
  ('cay-ve-digerleri', 30, 21000,
    'Chai Latte', 'Chai Latte', 'Чай латте',
    'Baharatlı siyah çay ve süt.', 'Spiced black tea and milk.', 'Чёрный чай со специями и молоком.'),
  ('cay-ve-digerleri', 40, 20000,
    'Sıcak çikolata', 'Hot chocolate', 'Горячий шоколад',
    'Bitter çikolata, sıcak süt.', 'Dark chocolate and hot milk.', 'Тёмный шоколад и горячее молоко.'),
  ('tatli-ve-atistirmalik', 10, 26000,
    'San Sebastian', 'San Sebastian cheesecake', 'Чизкейк Сан-Себастьян',
    'Yanık yüzeyli cheesecake.', 'Burnt-top cheesecake.', 'Чизкейк с карамелизованной корочкой.'),
  ('tatli-ve-atistirmalik', 20, 19000,
    'Brownie', 'Brownie', 'Брауни',
    'Yoğun çikolatalı, cevizli.', 'Rich chocolate with walnuts.', 'Насыщенный шоколадный вкус и грецкий орех.'),
  ('tatli-ve-atistirmalik', 30, 11000,
    'Kurabiye', 'Cookie', 'Печенье',
    'Tuzlu karamel ve çikolata parçalı.', 'Salted caramel and chocolate chunks.', 'С солёной карамелью и кусочками шоколада.'),
  ('tatli-ve-atistirmalik', 40, 15000,
    'Tereyağlı kruvasan', 'Butter croissant', 'Круассан',
    'Günlük, fırından.', 'Baked fresh every day.', 'Свежая выпечка каждый день.')
) as v (
  slug, sort, price_kurus,
  name_tr, name_en, name_ru,
  desc_tr, desc_en, desc_ru
)
join public.categories c on c.slug = v.slug
order by c.sort, v.sort;

commit;
