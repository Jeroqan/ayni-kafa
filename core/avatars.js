// Oyuncu avatarları: her tema stilinde 4 seçenek. SVG metni döndürür;
// web'de doğrudan, uygulamada react-native-svg'nin SvgXml'i ile çizilir.
// Renkler düz değer olarak gömülür (CSS değişkeni yok), böylece her yerde aynı görünür.

export const AVATAR_COUNT = 4;

const HAIR = ['#2a1912', '#8a4b2a', '#d9a44a', '#5b2f6e'];
const SKIN = ['#f6d1b5', '#e7b48e', '#c98f66', '#9c6644'];

function doodle(k, p) {
  const hair = [
    `<path d="M14 34c0-14 10-22 22-22s22 8 22 22c-6-6-12-9-22-9s-16 3-22 9z" fill="${HAIR[k]}"/>`,
    `<path d="M12 36c2-16 12-24 24-24s22 8 24 24c-4 4-6 16-6 22h-6V30H24v28h-6c0-6-2-18-6-22z" fill="${HAIR[k]}"/>`,
    `<path d="M16 30c2-10 10-17 20-17 12 0 20 8 20 17-8-1-12-6-14-10-4 6-14 10-26 10z" fill="${HAIR[k]}"/><circle cx="36" cy="10" r="7" fill="${HAIR[k]}"/>`,
    `<path d="M14 32c0-12 9-20 22-20s22 8 22 20l-4-6-4 5-5-6-5 5-4-6-5 6-4-5-5 6z" fill="${HAIR[k]}"/>`,
  ][k];
  const ink = '#2a1912';
  return `<circle cx="36" cy="38" r="33" fill="#fffaf4" stroke="${ink}" stroke-width="2.5"/>
    <circle cx="36" cy="40" r="20" fill="${SKIN[k]}" stroke="${ink}" stroke-width="2.2"/>${hair}
    <circle cx="29" cy="41" r="2.4" fill="${ink}"/><circle cx="43" cy="41" r="2.4" fill="${ink}"/>
    <path d="M30 49c3 3 9 3 12 0" stroke="${ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <circle cx="25" cy="47" r="3" fill="${p.acc}" opacity="0.35"/><circle cx="47" cy="47" r="3" fill="${p.acc}" opacity="0.35"/>`;
}

function blob(k) {
  const col = ['#ff5fa2', '#ffd23f', '#2ec4b6', '#ff8c42'][k];
  const shape = [
    'M36 8c16 0 28 12 28 30S52 66 36 66 8 56 8 38 20 8 36 8z',
    'M14 26c0-12 10-18 22-18s22 6 22 18v28c0 8-6 12-12 12H26c-6 0-12-4-12-12z',
    'M36 6l8 10 12-2-2 12 10 8-10 8 2 12-12-2-8 10-8-10-12 2 2-12-10-8 10-8-2-12 12 2z',
    'M36 10c14 0 26 10 26 26 0 18-12 30-26 30S10 54 10 36c0-16 12-26 26-26z',
  ][k];
  const extra = [
    '<path d="M30 6c2-4 8-4 10 0" stroke="#1d1a17" stroke-width="3" fill="none" stroke-linecap="round"/>',
    '<rect x="20" y="2" width="32" height="10" rx="5" fill="#1d1a17"/>',
    '',
    '<circle cx="52" cy="14" r="6" fill="#ffffff"/>',
  ][k];
  return `<path d="${shape}" fill="${col}"/>${extra}
    <ellipse cx="28" cy="36" rx="6" ry="7" fill="#ffffff"/><ellipse cx="45" cy="36" rx="6" ry="7" fill="#ffffff"/>
    <circle cx="29" cy="37" r="3" fill="#1d1a17"/><circle cx="46" cy="37" r="3" fill="#1d1a17"/>
    <path d="M28 49q8 8 17 0" fill="#1d1a17"/><path d="M31 51q5 3 11 0" fill="#ff5fa2"/>`;
}

function geo(k, p) {
  const col = ['#ff6b4a', '#f6c177', '#9ad1d4', '#f6efe6'][k];
  const shape = [
    `<circle cx="36" cy="36" r="24" fill="${col}"/>`,
    `<rect x="13" y="13" width="46" height="46" rx="10" fill="${col}"/>`,
    `<path d="M36 10l28 48H8z" fill="${col}"/>`,
    `<path d="M36 8l26 28-26 28L10 36z" fill="${col}"/>`,
  ][k];
  const y = k === 2 ? 42 : 36;
  return `<circle cx="36" cy="36" r="34" fill="#174f61" stroke="#2a6a80" stroke-width="2"/>${shape}
    <circle cx="30" cy="${y}" r="2.4" fill="#0f3d4c"/><circle cx="42" cy="${y}" r="2.4" fill="#0f3d4c"/>`;
}

// Modern temalar için: degrade daire, sade yüz, küçük bir ayırt edici parça
const GEM = [
  ['#7c5cff', '#ff6fa8'],
  ['#00c6ff', '#3a7bff'],
  ['#ffb547', '#ff6b6b'],
  ['#12d6a0', '#00a3ff'],
];
function gem(i) {
  const [c1, c2] = GEM[i];
  const id = `gm${i}`;
  const extra = [
    // 0: yan perçem
    `<path d="M18 26 C22 12 46 10 54 22 C44 18 32 20 18 26Z" fill="#ffffff" opacity=".9"/>`,
    // 1: gözlük
    `<g fill="none" stroke="#ffffff" stroke-width="2.6"><circle cx="28" cy="36" r="6"/><circle cx="44" cy="36" r="6"/><path d="M34 36h4"/></g>`,
    // 2: bere
    `<path d="M16 28 C18 12 54 12 56 28 Z" fill="#ffffff" opacity=".92"/><circle cx="36" cy="11" r="4" fill="#ffffff"/>`,
    // 3: yıldız yanak
    `<path d="M52 44 l1.6 3.4 3.6.4-2.7 2.4.8 3.6-3.3-1.9-3.3 1.9.8-3.6-2.7-2.4 3.6-.4z" fill="#ffffff" opacity=".9"/>`,
  ][i];
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
    <circle cx="36" cy="36" r="30" fill="url(#${id})"/>
    <ellipse cx="27" cy="22" rx="9" ry="5" fill="#ffffff" opacity=".22"/>
    ${i === 1 ? '' : '<circle cx="28" cy="36" r="2.8" fill="#ffffff"/><circle cx="44" cy="36" r="2.8" fill="#ffffff"/>'}
    ${i === 1 ? '<circle cx="28" cy="36" r="2" fill="#ffffff"/><circle cx="44" cy="36" r="2" fill="#ffffff"/>' : ''}
    <path d="M28 46 Q36 53 44 46" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
    ${extra}`;
}

/**
 * @param {'doodle'|'blob'|'geo'|'gem'} style  temanın avatar stili
 * @param {number} k  0..3
 * @param {object} p  tema renkleri (palette)
 */
export function avatarSvg(style, k, p) {
  const i = ((k % AVATAR_COUNT) + AVATAR_COUNT) % AVATAR_COUNT;
  const body = style === 'blob' ? blob(i) : style === 'geo' ? geo(i, p) : style === 'gem' ? gem(i) : doodle(i, p);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72">${body}</svg>`;
}
