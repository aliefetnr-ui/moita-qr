import type { Localized } from "./types.ts";

type SampleProduct = { name: Localized; desc: Localized; priceTL: number };
type SampleCategory = {
  slug: string;
  name: Localized;
  products: SampleProduct[];
};

function text(tr: string, en: string, ru: string): Localized {
  return { tr, en, ru };
}

function item(
  priceTL: number,
  name: Localized,
  desc: Localized,
): SampleProduct {
  return { name, desc, priceTL };
}

/** Türkçe ürün adı → public/ornek içindeki CC0 fotoğraf. Migration'daki listeyle aynı kalmalı. */
export const SAMPLE_PHOTOS: Record<string, string> = {
  Espresso: "ornek/espresso.jpg",
  Cortado: "ornek/cortado.jpg",
  "Flat White": "ornek/flat-white.jpg",
  Cappuccino: "ornek/cappuccino.jpg",
  Latte: "ornek/latte.jpg",
  "Chemex (2 kişilik)": "ornek/chemex.jpg",
  "Türk kahvesi": "ornek/turk-kahvesi.jpg",
  "Cold Brew": "ornek/cold-brew.jpg",
  "Iced Latte": "ornek/iced-latte.jpg",
  "Iced Americano": "ornek/iced-americano.jpg",
  "Ev yapımı limonata": "ornek/limonata.jpg",
  "Matcha Latte": "ornek/matcha-latte.jpg",
};

/** Örnek menü ve fiyatlar. Gerçekleri yönetim panelinden girilecek. */
export const SAMPLE_MENU: SampleCategory[] = [
  {
    slug: "espresso",
    name: text("Espresso bazlı", "Espresso", "На основе эспрессо"),
    products: [
      item(
        120,
        text("Espresso", "Espresso", "Эспрессо"),
        text(
          "Tek shot, günün çekirdeği.",
          "Single shot, bean of the day.",
          "Один шот на зерне дня.",
        ),
      ),
      item(
        150,
        text("Americano", "Americano", "Американо"),
        text(
          "Çift shot ve sıcak su.",
          "Double shot and hot water.",
          "Двойной шот и горячая вода.",
        ),
      ),
      item(
        160,
        text("Cortado", "Cortado", "Кортадо"),
        text(
          "Eşit oranda espresso ve süt.",
          "Equal parts espresso and milk.",
          "Эспрессо и молоко в равных долях.",
        ),
      ),
      item(
        185,
        text("Flat White", "Flat White", "Флэт уайт"),
        text(
          "Çift ristretto, ince köpüklü süt.",
          "Double ristretto with silky steamed milk.",
          "Двойной ристретто и молоко с нежной пенкой.",
        ),
      ),
      item(
        185,
        text("Cappuccino", "Cappuccino", "Капучино"),
        text(
          "Espresso, süt ve bol köpük.",
          "Espresso, milk and plenty of foam.",
          "Эспрессо, молоко и пышная пенка.",
        ),
      ),
      item(
        190,
        text("Latte", "Latte", "Латте"),
        text(
          "Yumuşak içimli, bol sütlü.",
          "Smooth and milky.",
          "Мягкий вкус, много молока.",
        ),
      ),
      item(
        210,
        text("Mocha", "Mocha", "Мокко"),
        text(
          "Bitter çikolata, espresso ve süt.",
          "Dark chocolate, espresso and milk.",
          "Тёмный шоколад, эспрессо и молоко.",
        ),
      ),
    ],
  },
  {
    slug: "demleme",
    name: text("Demleme", "Brewed", "Альтернатива"),
    products: [
      item(
        200,
        text("V60", "V60", "V60"),
        text(
          "Tek kökenli çekirdekle filtre demleme.",
          "Pour-over with single-origin beans.",
          "Фильтр-кофе из моносортового зерна.",
        ),
      ),
      item(
        360,
        text("Chemex (2 kişilik)", "Chemex (for two)", "Кемекс (на двоих)"),
        text(
          "Paylaşmak için temiz ve berrak bir demleme.",
          "A clean, clear brew to share.",
          "Чистый и прозрачный вкус, чтобы разделить на двоих.",
        ),
      ),
      item(
        130,
        text("Türk kahvesi", "Turkish coffee", "Кофе по-турецки"),
        text(
          "Közde, yanında lokum ve su.",
          "Brewed over embers, served with Turkish delight and water.",
          "Сварен на углях, подаётся с лукумом и водой.",
        ),
      ),
    ],
  },
  {
    slug: "soguk",
    name: text("Soğuk", "Cold", "Холодные напитки"),
    products: [
      item(
        200,
        text("Cold Brew", "Cold Brew", "Колд брю"),
        text(
          "18 saat soğuk demleme.",
          "Steeped cold for 18 hours.",
          "Холодное заваривание 18 часов.",
        ),
      ),
      item(
        200,
        text("Iced Latte", "Iced Latte", "Айс латте"),
        text(
          "Buz, süt ve çift shot.",
          "Ice, milk and a double shot.",
          "Лёд, молоко и двойной шот.",
        ),
      ),
      item(
        160,
        text("Iced Americano", "Iced Americano", "Айс американо"),
        text(
          "Buz üzerine çift shot.",
          "Double shot over ice.",
          "Двойной шот со льдом.",
        ),
      ),
      item(
        220,
        text("Espresso Tonic", "Espresso Tonic", "Эспрессо-тоник"),
        text(
          "Tonik, buz ve portakal kabuğu.",
          "Tonic, ice and orange peel.",
          "Тоник, лёд и апельсиновая цедра.",
        ),
      ),
      item(
        170,
        text("Ev yapımı limonata", "House lemonade", "Домашний лимонад"),
        text(
          "Taze sıkım limon ve nane.",
          "Freshly squeezed lemon and mint.",
          "Свежевыжатый лимон и мята.",
        ),
      ),
    ],
  },
  {
    slug: "cay-ve-digerleri",
    name: text("Çay ve diğerleri", "Tea & more", "Чай и другое"),
    products: [
      item(
        60,
        text("Çay", "Turkish tea", "Турецкий чай"),
        text(
          "İnce belli bardakta.",
          "Served in a tulip-shaped glass.",
          "В традиционном стакане-тюльпане.",
        ),
      ),
      item(
        230,
        text("Matcha Latte", "Matcha Latte", "Матча латте"),
        text(
          "Seremonik matcha ve süt.",
          "Ceremonial matcha and milk.",
          "Церемониальная матча и молоко.",
        ),
      ),
      item(
        210,
        text("Chai Latte", "Chai Latte", "Чай латте"),
        text(
          "Baharatlı siyah çay ve süt.",
          "Spiced black tea and milk.",
          "Чёрный чай со специями и молоком.",
        ),
      ),
      item(
        200,
        text("Sıcak çikolata", "Hot chocolate", "Горячий шоколад"),
        text(
          "Bitter çikolata, sıcak süt.",
          "Dark chocolate and hot milk.",
          "Тёмный шоколад и горячее молоко.",
        ),
      ),
    ],
  },
  {
    slug: "tatli-ve-atistirmalik",
    name: text(
      "Tatlı ve atıştırmalık",
      "Sweets & bites",
      "Десерты и выпечка",
    ),
    products: [
      item(
        260,
        text(
          "San Sebastian",
          "San Sebastian cheesecake",
          "Чизкейк Сан-Себастьян",
        ),
        text(
          "Yanık yüzeyli cheesecake.",
          "Burnt-top cheesecake.",
          "Чизкейк с карамелизованной корочкой.",
        ),
      ),
      item(
        190,
        text("Brownie", "Brownie", "Брауни"),
        text(
          "Yoğun çikolatalı, cevizli.",
          "Rich chocolate with walnuts.",
          "Насыщенный шоколадный вкус и грецкий орех.",
        ),
      ),
      item(
        110,
        text("Kurabiye", "Cookie", "Печенье"),
        text(
          "Tuzlu karamel ve çikolata parçalı.",
          "Salted caramel and chocolate chunks.",
          "С солёной карамелью и кусочками шоколада.",
        ),
      ),
      item(
        150,
        text("Tereyağlı kruvasan", "Butter croissant", "Круассан"),
        text(
          "Günlük, fırından.",
          "Baked fresh every day.",
          "Свежая выпечка каждый день.",
        ),
      ),
    ],
  },
];
