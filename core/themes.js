// Aynı Kafa temaları. Web sürümü ve Expo uygulaması aynı dosyayı kullanır.
// Temalar oynanışı değiştirmez; yalnız renk, yazı tipi ve avatar stilini değiştirir.
//
// Erişim:
//   free: true          herkese açık (varsayılan tema)
//   plus: true          Aynı Kafa Plus aboneliğine dahil
//   price               abonelik istemeyen için tek seferlik alım (₺)
//   season              dönemlik tema: yalnız bu tarihler arasında listelenir (AA-GG, yıl dönümü sarar)
//
// Renk anahtarları:
//   bg, bg2      zemin ve ikinci zemin (rozetler, alt bant)
//   ink, soft    zemin üstündeki yazı ve soluk yazı
//   card         kartlar, seçenekler, giriş kutuları
//   cink, csoft  kart üstündeki yazı ve soluk yazı
//   acc, accDark vurgu (ana düğme) ve basılı gölgesi
//   blue         ikinci vurgu (tekrar sorusu rozeti)
//   ok           eşleşme rengi
//   line, shadow çizgi ve kart gölgesi
//   acc2         (modern) ana düğme degradesinin ikinci rengi
//   bgg          (modern) zemin degradesinin ikinci rengi
//
// Görünüm (style):
//   'classic'  el çizimi hissi: kalın kenar, kayık gölge, hafif eğik kartlar (varsayılan)
//   'modern'   yumuşak gölge, ince kenar, degrade düğmeler, hap biçimli butonlar, buzlu cam kartlar

const defterLight = {
  bg: '#fde3d1', bg2: '#f9cfb4', card: '#fffaf4', ink: '#2a1912', soft: '#7a5848', cink: '#2a1912', csoft: '#7a5848',
  acc: '#e4572e', accDark: '#a83a1c', blue: '#3d5a98', ok: '#2f7d5b', line: '#ecc0a4', shadow: '#d9a98a', spark: '#f2b134',
};
const defterDark = {
  bg: '#21140f', bg2: '#2e1c15', card: '#33241d', ink: '#fbe8dc', soft: '#c9a593', cink: '#fbe8dc', csoft: '#c9a593',
  acc: '#ff7a52', accDark: '#b5502f', blue: '#8fa9e6', ok: '#6fd1a4', line: '#4a342a', shadow: '#0d0705', spark: '#f2b134',
};
const pop = {
  bg: '#3b4cca', bg2: '#ffe27a', card: '#ffffff', ink: '#ffffff', soft: '#d6dbff', cink: '#1d1a17', csoft: '#5b5f7a',
  acc: '#ff5fa2', accDark: '#c23a7a', blue: '#3b4cca', ok: '#ffd23f', line: '#c9cff5', shadow: '#1d2780', spark: '#2ec4b6',
};
const gece = {
  bg: '#0f3d4c', bg2: '#1d5a6e', card: '#174f61', ink: '#f6efe6', soft: '#a9cbd0', cink: '#f6efe6', csoft: '#a9cbd0',
  acc: '#ff6b4a', accDark: '#b8452e', blue: '#2f7f94', ok: '#f6c177', line: '#2a6a80', shadow: '#082a35', spark: '#9ad1d4',
};

const akisLight = {
  bg: '#f3f1ff', bgg: '#ffe9f3', bg2: '#e9e5ff', card: '#ffffff', ink: '#1b1640', soft: '#6b6790', cink: '#1b1640', csoft: '#6b6790',
  acc: '#6d4aff', acc2: '#ff5c9a', accDark: '#4b2fd1', blue: '#3a7bff', ok: '#12b886', line: '#e4e0f7', shadow: '#5b45c9', spark: '#ffb547',
};
const akisDark = {
  bg: '#110f24', bgg: '#24113a', bg2: '#1e1b3a', card: '#1c1934', ink: '#f2f0ff', soft: '#a7a3c9', cink: '#f2f0ff', csoft: '#a7a3c9',
  acc: '#8b6cff', acc2: '#ff6fa8', accDark: '#5a3fe0', blue: '#6ea0ff', ok: '#3ddba8', line: '#2e2a52', shadow: '#000000', spark: '#ffc56b',
};
const neon = {
  bg: '#070b1a', bgg: '#0f2340', bg2: '#121a33', card: '#111a30', ink: '#eef4ff', soft: '#8fa0c4', cink: '#eef4ff', csoft: '#8fa0c4',
  acc: '#00d4ff', acc2: '#7c5cff', accDark: '#0090b8', blue: '#7c5cff', ok: '#3cff9e', line: '#22304f', shadow: '#000000', spark: '#ff4fd8',
};

export const THEMES = [
  {
    id: 'defter', name: 'Defter', blurb: 'Sıcak renkler, el yazısı, çizgi yüzlü avatarlar.',
    free: true, light: defterLight, dark: defterDark,
    head: { family: 'Caveat', weight: 700, scale: 1 }, body: 'Nunito', avatar: 'doodle', radius: 18,
  },
  {
    id: 'pop', name: 'Tatlı Pop', blurb: 'Canlı kobalt ve pembe, tombul karakterler.',
    plus: true, price: 29, light: pop, dark: pop,
    head: { family: 'Baloo 2', weight: 800, scale: 0.86 }, body: 'DM Sans', avatar: 'blob', radius: 22,
  },
  {
    id: 'gece', name: 'Gece Masası', blurb: 'Gece mavisi ve mercan, sade geometrik çizgiler.',
    plus: true, price: 29, light: gece, dark: gece,
    head: { family: 'Unbounded', weight: 700, scale: 0.66 }, body: 'DM Sans', avatar: 'geo', radius: 8,
  },
  {
    id: 'akis', name: 'Akış', blurb: 'Modern: yumuşak degradeler, hap düğmeler, buzlu cam kartlar.',
    free: true, light: akisLight, dark: akisDark, style: 'modern',
    head: { family: 'Plus Jakarta Sans', weight: 800, scale: 0.62 }, body: 'Plus Jakarta Sans', avatar: 'gem', radius: 20,
  },
  {
    id: 'neon', name: 'Neon', blurb: 'Modern ve koyu: lacivert zemin, parlayan camgöbeği ve mor.',
    plus: true, price: 29, light: neon, dark: neon, style: 'modern',
    head: { family: 'Space Grotesk', weight: 700, scale: 0.64 }, body: 'Plus Jakarta Sans', avatar: 'gem', radius: 16,
  },
  // Dönemlik tema örneği (henüz çizilmedi). Eklemek için yukarıdaki biçimde yaz ve season ver:
  // { id: 'yilbasi', name: 'Yılbaşı', plus: true, price: 29, season: { from: '12-01', to: '01-06' }, ... }
];

export const DEFAULT_THEME = 'defter';

function md(date) {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${m}-${d}`;
}

/** Bu tarihte listelenen temalar (dönemlik olanlar yalnız kendi tarihlerinde). */
export function availableThemes(date = new Date(), list = THEMES) {
  const today = md(date);
  return list.filter((t) => {
    if (!t.season) return true;
    const { from, to } = t.season;
    return from <= to ? today >= from && today <= to : today >= from || today <= to;
  });
}

export function getTheme(id, list = THEMES) {
  return list.find((t) => t.id === id) || list.find((t) => t.id === DEFAULT_THEME);
}

/** Tema açık mı: ücretsizse, Plus varsa, tek tek alındıysa ya da test modu açıksa. */
export function themeUnlocked(theme, { plus = false, owned = [], testMode = false } = {}) {
  return !!(theme.free || testMode || (theme.plus && plus) || owned.includes(theme.id));
}

/** Temanın görünüm biçimi: 'classic' ya da 'modern'. */
export function themeStyle(theme) {
  return theme.style || 'classic';
}

/** Tema açık ve koyu için ayrı renk taşıyor mu (sistemin görünümünü izler). */
export function followsSystem(theme) {
  return theme.light !== theme.dark;
}

/** Açık/koyu görünüm için renkler. */
export function palette(theme, dark) {
  return dark ? theme.dark : theme.light;
}
