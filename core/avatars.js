// Oyuncu avatarları. SVG metni döndürür; web'de doğrudan, uygulamada react-native-svg'nin
// SvgXml'i ile çizilir. Renkler düz değer olarak gömülür (CSS değişkeni yok).
//
// Numaralar kalıcıdır: telefonda ada göre saklanır ve odada sunucuya gider.
//   0..3    ilk sürümün yüzleri, her temada kendi çizimi (değiştirme)
//   4..15   herkese açık yeni avatarlar
//   16..    destelerle ve Plus ile gelenler
// Yeni avatarı listenin SONUNA ekle; araya ekleme, silme ya da sıra değiştirme yapma.
// Sunucu 0..255 arasını kabul eder (supabase/03_avatarlar.sql). O dosya çalıştırılmadıysa
// 15'ten büyük numaralar odada 15 (Robot) olarak görünür.

const HAIR = ['#2a1912', '#8a4b2a', '#d9a44a', '#5b2f6e'];
const SKIN = ['#f6d1b5', '#e7b48e', '#c98f66', '#9c6644'];

// ---------------------------------------------------------------- ilk dört yüz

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

function geo(k) {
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
  ['#ff7eb3', '#ff5c5c'],
  ['#9b8cff', '#5b45e0'],
  ['#4fd1c5', '#2f7fd6'],
];
const gemDefs = (id, [c1, c2]) =>
  `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>`;

function gem(i) {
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
  return `${gemDefs(id, GEM[i])}
    <circle cx="36" cy="36" r="30" fill="url(#${id})"/>
    <ellipse cx="27" cy="22" rx="9" ry="5" fill="#ffffff" opacity=".22"/>
    ${i === 1 ? '' : '<circle cx="28" cy="36" r="2.8" fill="#ffffff"/><circle cx="44" cy="36" r="2.8" fill="#ffffff"/>'}
    ${i === 1 ? '<circle cx="28" cy="36" r="2" fill="#ffffff"/><circle cx="44" cy="36" r="2" fill="#ffffff"/>' : ''}
    <path d="M28 46 Q36 53 44 46" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
    ${extra}`;
}

// ---------------------------------------------------------------- yeni karakterler
// Her karakter bir kez tarif edilir, dört stil onu kendi diliyle çizer. Böylece odada
// herkes farklı temada olsa da aynı karakteri görür.
//
// Parça: [rol, 'yol'] ya da [rol, [cx, cy, rx, ry?]].
//   m gövde · a, b ikinci ve üçüncü renk · w açık · d koyu · l ince çizgi · t kalın çizgi (a rengi)
// c: doğal renkler { m, a, b, w, d } · g: Gece Masası renkleri [m, a, b] · q: degrade sırası
// f: yüz { y, dx, m (ağız yüksekliği), on (gözün üstünde durduğu rol), mon (ağzın), eyes, cheeks }

const dot = (cx, cy, r, ry = r) => [cx, cy, r, ry];

const CHARS = {
  4: { // Kedi
    c: { m: '#f2a65a', a: '#ffd9c2' }, g: ['sand', 'coral', 'cream'], q: 2,
    p: [['m', 'M18 34L16 12L33 23z'], ['m', 'M54 34L56 12L39 23z'], ['a', 'M20 26L19.5 18L26 22.5z'], ['a', 'M52 26L52.5 18L46 22.5z'],
      ['m', dot(36, 40, 20)], ['l', 'M36 22v6M30.5 23.5l1 4M41.5 23.5l-1 4'], ['l', 'M11 43l8 1.5M11 50l8-1.5M61 43l-8 1.5M61 50l-8-1.5'], ['a', 'M33.5 45h5L36 48z']],
    f: { y: 40, m: 50, w: 4 },
  },
  5: { // Köpek
    c: { m: '#ecc79d', a: '#8a5a3c', w: '#fff3e4' }, g: ['cream', 'coral', 'sand'], q: 3,
    p: [['m', dot(36, 39, 20)], ['a', 'M20 22C7 21 6 40 11 50C18 53 22 42 23 32z'], ['a', 'M52 22C65 21 66 40 61 50C54 53 50 42 49 32z'],
      ['w', dot(36, 50, 10, 7.5)], ['d', dot(36, 46.5, 3.8, 2.8)]],
    f: { y: 37, dx: 7, m: 52, w: 3.5, mon: 'w', cheeks: false },
  },
  6: { // Tilki
    c: { m: '#e8703a', a: '#7a3118', w: '#fff3e4' }, g: ['coral', 'sand', 'cream'], q: 4,
    p: [['m', 'M12 11L28 21Q36 18.5 44 21L60 11Q61 26 57 37Q52 53 36 63Q20 53 15 37Q11 26 12 11z'], ['a', 'M16 17.5L24 22.5L17 29z'], ['a', 'M56 17.5L48 22.5L55 29z'],
      ['w', 'M16 40Q28 41 36 61Q22 54 16 40z'], ['w', 'M56 40Q44 41 36 61Q50 54 56 40z'], ['d', dot(36, 60, 3.6, 3)]],
    f: { y: 38, dx: 8, m: null, cheeks: false },
  },
  7: { // Baykuş
    c: { m: '#a77b52', a: '#f2b134', w: '#fff3e4' }, g: ['aqua', 'coral', 'cream'], q: 5,
    p: [['m', 'M13 12Q22 20 36 19Q50 20 59 12Q61 34 57 48Q51 63 36 63Q21 63 15 48Q11 34 13 12z'], ['w', dot(26.5, 35, 9.5)], ['w', dot(45.5, 35, 9.5)],
      ['a', 'M32 42h8L36 49z'], ['l', 'M26 52q2.5 3 5 0M33.5 56q2.5 3 5 0M41 52q2.5 3 5 0']],
    f: { y: 35, dx: 9.5, m: null, on: 'w', cheeks: false },
  },
  8: { // Panda
    c: { m: '#ffffff', d: '#33302e' }, g: ['cream', 'sand', 'coral'], q: 6,
    p: [['d', dot(19, 22, 8)], ['d', dot(53, 22, 8)], ['m', dot(36, 40, 21)], ['d', 'M31 35C35 39 32 48 26 48C20 48 20 41 24 37C26 34.5 29 33.5 31 35z'], ['d', 'M41 35C37 39 40 48 46 48C52 48 52 41 48 37C46 34.5 43 33.5 41 35z'],
      ['d', dot(36, 48, 3, 2.2)]],
    f: { y: 41, dx: 9, m: 53, w: 4, on: 'd', cheeks: false, small: true },
  },
  9: { // Tavşan
    c: { m: '#d9cdea', a: '#f4a9b8', w: '#ffffff' }, g: ['cream', 'coral', 'sand'], q: 0,
    p: [['m', 'M26 32C15 20 16 4 22 4C30 4 33 17 33 27z'], ['m', 'M46 32C57 20 56 4 50 4C42 4 39 17 39 27z'], ['a', 'M26 26C20 18 20 9 22.5 9C26 9 28.5 17 29 24z'], ['a', 'M46 26C52 18 52 9 49.5 9C46 9 43.5 17 43 24z'],
      ['m', dot(36, 43, 19.5)], ['w', 'M32.5 51h7v4.5q0 2-3.5 2t-3.5-2z'], ['a', 'M33 46h6L36 49z']],
    f: { y: 42, m: null },
  },
  10: { // Kıvırcık
    c: { m: '#c98f66', a: '#3b2314' }, g: ['sand', 'coral', 'cream'], q: 1,
    p: [['a', dot(16, 36, 8)], ['a', dot(56, 36, 8)], ['a', dot(18, 24, 9)], ['a', dot(54, 24, 9)], ['a', dot(28, 14.5, 9)], ['a', dot(44, 14.5, 9)],
      ['m', dot(36, 42, 19)], ['a', dot(25, 26, 6.5)], ['a', dot(36, 23.5, 7)], ['a', dot(47, 26, 6.5)]],
    f: { y: 42, m: 50 },
  },
  11: { // Eşarplı
    c: { m: '#f1c9a5', a: '#2f8f83' }, g: ['cream', 'aqua', 'coral'], q: 3,
    p: [['a', 'M36 9C17 9 11 25 13 41C14 55 22 64 36 65C50 64 58 55 59 41C61 25 55 9 36 9z'], ['m', dot(36, 38, 14.5, 17)], ['l', 'M20 51Q30 63 50 55M17 24Q24 14 36 14']],
    f: { y: 38, dx: 6.5, m: 46, w: 4.5 },
  },
  12: { // Gözlüklü
    c: { m: '#f6d1b5', a: '#b5482a', b: '#2a1912' }, g: ['cream', 'coral', 'aqua'], q: 5,
    p: [['a', 'M12 40C10 18 24 9 36 9C48 9 62 18 60 40L61 56Q54 60 50 55H22Q18 60 11 56z'], ['m', dot(36, 42, 18.5)], ['a', 'M17 38C16 24 26 16 37 16C48 16 56 26 55 38C47 36 43 31 41 26C37 33 27 37 17 38z'],
      ['r', dot(28, 43, 6.5)], ['r', dot(44, 43, 6.5)], ['l', 'M34.5 43h3']],
    f: { y: 43, dx: 8, m: 53.5, w: 4, cheeks: false, small: true },
  },
  13: { // Sakallı
    c: { m: '#e7b48e', a: '#7a3f22', b: '#3d5a98', w: '#dfe7f7' }, g: ['sand', 'coral', 'aqua'], q: 6,
    p: [['m', dot(36, 40, 20)], ['a', 'M15.5 38C14 56 24 66 36 66C48 66 58 56 56.5 38C52 46 46 47 36 46.5C26 47 20 46 15.5 38z'], ['b', 'M16 32C14 16 25 8 36 8C47 8 58 16 56 32z'],
      ['w', 'M16 26H56Q60 26 60 30T56 34H16Q12 34 12 30T16 26z']],
    f: { y: 41, dx: 7.5, m: 53, w: 4.5, mon: 'a', cheeks: false },
  },
  14: { // Kasketli
    c: { m: '#9c6644', a: '#2a1912', b: '#d8412f', w: '#ffe9d6' }, g: ['sand', 'aqua', 'coral'], q: 4,
    p: [['a', 'M15 44V28H57V44L52 38H20z'], ['m', dot(36, 42, 18.5)], ['b', 'M16 31C15 16 25 9 36 9C47 9 57 16 56 31z'], ['w', 'M28 31C27 19 31 13 36 13C41 13 45 19 44 31z'], ['b', 'M15 28H60Q68 30 66 35Q42 32 15 35z']],
    f: { y: 43, m: 51 },
  },
  15: { // Robot
    c: { m: '#a9bccd', a: '#e4572e', w: '#eaf2f8', d: '#2b3a4a' }, g: ['aqua', 'coral', 'sand'], q: 1,
    p: [['l', 'M36 18V10'], ['a', dot(36, 8.5, 4)], ['a', 'M10 34H16V48H10Q8 48 8 46V36Q8 34 10 34z'], ['a', 'M62 34H56V48H62Q64 48 64 46V36Q64 34 62 34z'],
      ['m', 'M24 17H48Q58 17 58 27V53Q58 63 48 63H24Q14 63 14 53V27Q14 17 24 17z'], ['d', 'M27 25H45Q52 25 52 32V40Q52 47 45 47H27Q20 47 20 40V32Q20 25 27 25z'], ['l', 'M27 55h18M31.5 52.5v5M36 52.5v5M40.5 52.5v5']],
    f: { y: 36, dx: 7.5, m: null, on: 'd', cheeks: false },
  },

  // ----- Ev Hali destesi
  16: { // Havlulu
    c: { m: '#f6d1b5', a: '#7fc4c9', w: '#d6f0f2' }, g: ['cream', 'aqua', 'coral'], q: 6,
    p: [['m', dot(36, 43, 19)], ['a', 'M14 37C8 18 24 5 40 7C56 8 64 24 58 37C46 27 27 27 14 37z'], ['w', 'M38 7C44 -1 60 4 58 18C50 19 42 15 38 7z'], ['l', 'M20 29Q30 15 44 16M26 28Q34 21 48 24']],
    f: { y: 43, m: 51 },
  },
  17: { // Kumandalı
    c: { m: '#4a5163', a: '#e4572e', w: '#dfe4ee', d: '#4a5163' }, g: ['aqua', 'coral', 'sand'], q: 5,
    p: [['m', 'M29 4H43Q53 4 53 14V58Q53 68 43 68H29Q19 68 19 58V14Q19 4 29 4z'], ['a', dot(44.5, 12.5, 3.6)], ['w', dot(28, 48, 3.2)], ['w', dot(36, 48, 3.2)], ['w', dot(44, 48, 3.2)], ['w', dot(28, 57.5, 3.2)], ['w', dot(36, 57.5, 3.2)], ['w', dot(44, 57.5, 3.2)]],
    f: { y: 26, dx: 7, m: 34, w: 4.5, on: 'dm', mon: 'dm', cheeks: false },
  },
  18: { // Terlikli
    c: { m: '#f08fae', w: '#fff3f7', d: '#8a5a3c' }, g: ['coral', 'sand', 'aqua'], q: 4,
    p: [['d', 'M12 54H60Q66 54 66 59.5T60 65H12Q6 65 6 59.5T12 54z'], ['m', 'M10 57C8 34 20 22 36 22C52 22 64 34 62 57z'], ['w', dot(19, 27, 7)], ['w', dot(53, 27, 7)], ['w', dot(27.5, 20, 7.5)], ['w', dot(44.5, 20, 7.5)], ['w', dot(36, 17.5, 7.5)]],
    f: { y: 40, m: 48 },
  },
  19: { // Çaydanlık
    c: { m: '#c3d0da', a: '#d9572e', w: '#fff3e4', d: '#4a3a33' }, g: ['cream', 'coral', 'aqua'], q: 2,
    p: [['m', 'M53 44L67 33L69 37L58 56z'], ['T', 'M17 42C4 40 4 58 17 57'], ['m', 'M17 34H55Q62 66 47 66H25Q10 66 17 34z'], ['a', 'M22 17H50Q55 34 48 36H24Q17 34 22 17z'], ['w', 'M20 18Q36 7 52 18z'], ['d', dot(36, 9, 3.4)], ['w', dot(28, 26.5, 2)], ['w', dot(36, 26.5, 2)], ['w', dot(44, 26.5, 2)]],
    f: { y: 48, dx: 7.5, m: 55, w: 4.5 },
  },

  // ----- Yılbaşı destesi
  20: { // Yılbaşı bereli
    c: { m: '#e7b48e', b: '#c9303a', w: '#ffffff', a: '#2f8f5b' }, g: ['sand', 'aqua', 'coral'], q: 4,
    p: [['a', 'M17 55Q36 66 55 55L56 63Q36 73 16 63z'], ['m', dot(36, 41, 19)], ['b', 'M16 32C17 14 32 5 46 9C58 12 64 24 63 37C58 33 57 30 55 32z'], ['w', 'M16 27H56Q61 27 61 31.5T56 36H16Q11 36 11 31.5T16 27z'], ['w', dot(62, 39, 5.5)]],
    f: { y: 43, m: 50 },
  },
  21: { // Geyik
    c: { m: '#b07a4a', a: '#6e4526', w: '#f3dcc0', b: '#c9303a', d: '#33201a' }, g: ['sand', 'coral', 'aqua'], q: 2,
    p: [['T', 'M27 24C21 18 19 12 20 5M21 15L12 11'], ['T', 'M45 24C51 18 53 12 52 5M51 15L60 11'], ['m', 'M21 32L6 27Q8 39 21 41z'], ['m', 'M51 32L66 27Q64 39 51 41z'], ['m', 'M36 20C51 20 55 31 53 43C51 57 45 64 36 64C27 64 21 57 19 43C17 31 21 20 36 20z'],
      ['w', dot(36, 54, 11.5, 8.5)], ['d', dot(36, 49.5, 4.5, 3.2)], ['b', dot(11, 15.5, 3.4)], ['w', dot(61, 15.5, 3.4)]],
    f: { y: 38, dx: 7, m: 56, w: 4, mon: 'w', cheeks: false },
  },
  22: { // Kardan adam
    c: { m: '#ffffff', a: '#f08a35', b: '#c9303a', d: '#33302e' }, g: ['cream', 'coral', 'aqua'], q: 1,
    p: [['m', dot(36, 42, 21)], ['b', 'M17 54Q36 65 55 54L57 62Q36 73 15 62z'], ['d', 'M24 5H48L49.5 23H22.5z'], ['b', 'M22.5 15.5H49.5V22H22.5z'], ['d', 'M17 21H55Q58 21 58 23.5T55 26H17Q14 26 14 23.5T17 21z'], ['a', 'M34 41L53 46L34 47.5Q31 44 34 41z']],
    f: { y: 37, dx: 8, m: 51, w: 4.5, cheeks: false },
  },
  23: { // Çam ağacı
    c: { m: '#2f8f5b', a: '#f2b134', b: '#8a4b2a', w: '#ff8a7a' }, g: ['aqua', 'sand', 'coral'], q: 3,
    p: [['b', 'M31 58H41V69H31z'], ['m', 'M36 9L51 27H46L58 43H52L65 61Q36 66 7 61L20 43H14L26 27H21z'], ['a', 'M36 1L38.5 6.5L44.5 7.2L40 11.2L41.3 17L36 14L30.7 17L32 11.2L27.5 7.2L33.5 6.5z'], ['w', dot(30, 27, 2.8)], ['a', dot(44, 32, 2.8)], ['a', dot(19, 56, 2.8)], ['w', dot(53, 56, 2.8)]],
    f: { y: 43, dx: 7, m: 51, w: 4.5, cheeks: false },
  },

  // ----- Gelecek Planları destesi
  24: { // Astronot
    c: { m: '#f4f4f8', a: '#e4572e', d: '#2b3a67', w: '#ffffff' }, g: ['cream', 'coral', 'aqua'], q: 5,
    p: [['a', 'M20 57H52L56 67H16z'], ['a', dot(11, 37, 5)], ['a', dot(61, 37, 5)], ['m', dot(36, 36, 26)], ['d', 'M31 20H41Q55 20 55 36T41 52H31Q17 52 17 36T31 20z'], ['w', 'M22 31Q24 24.5 31 24Q25 27 24 33z']],
    f: { y: 36, dx: 7, m: 43, w: 4.5, on: 'd', mon: 'd', cheeks: false },
  },
  25: { // Kristal küre
    c: { m: '#b9a2f2', a: '#e0a52e', w: '#fffaf4' }, g: ['aqua', 'sand', 'coral'], q: 0,
    p: [['a', 'M20 53H52L59 66H13z'], ['m', dot(36, 32, 24.5)], ['w', 'M19 27Q21 15 32 12.5Q24 18 22.5 28z'], ['w', 'M49 13L50.7 17.3L55 19L50.7 20.7L49 25L47.3 20.7L43 19L47.3 17.3z']],
    f: { y: 34, m: 42 },
  },
  26: { // Hayaldeki ev
    c: { m: '#f6d9a8', a: '#c94f36', b: '#8a4b2a', w: '#d6f0f2' }, g: ['cream', 'coral', 'sand'], q: 2,
    p: [['b', 'M46 9H54V27H46z'], ['m', 'M14 32H58V61Q58 65 54 65H18Q14 65 14 61z'], ['a', 'M36 6L67 33Q69 38 63 38H9Q3 38 5 33z'], ['w', dot(36, 26, 5)]],
    f: { y: 48, m: 55.5 },
  },
  27: { // Dede
    c: { m: '#f0c3a0', a: '#ffffff', b: '#2a1912' }, g: ['sand', 'cream', 'coral'], q: 6,
    p: [['a', dot(16, 36, 8, 10)], ['a', dot(56, 36, 8, 10)], ['m', dot(36, 38, 21)], ['r', dot(27.5, 38, 7)], ['r', dot(44.5, 38, 7)], ['l', 'M34.5 38h3'], ['l', 'M29 23q7-3 14 0'], ['a', 'M36 49C31 44 21 46 18 54C26 58 33 57 36 54C39 57 46 58 54 54C51 46 41 44 36 49z']],
    f: { y: 38, dx: 8.5, m: null, cheeks: false, small: true },
  },

  // ----- Plus
  28: { // Aslan
    c: { m: '#f4c15d', a: '#b5622a', b: '#ffd84d', w: '#fff3e4', d: '#4a2a18' }, g: ['sand', 'coral', 'cream'], q: 2,
    p: [['a', 'M36 14Q42 9 47 15Q55 13 56 21Q64 23 61 31Q67 37 61 43Q64 51 56 53Q55 61 47 60Q42 67 36 62Q30 67 25 60Q17 61 16 53Q8 51 11 43Q5 37 11 31Q8 23 16 21Q17 13 25 15Q30 9 36 14z'], ['m', dot(36, 39, 17.5)], ['w', dot(36, 47.5, 8.5, 6)], ['d', 'M32 43h8L36 47z'],
      ['b', 'M24 19L21 4L30 10.5L36 1L42 10.5L51 4L48 19Q36 23 24 19z']],
    f: { y: 36, dx: 7, m: 49, w: 3.5, mon: 'w', cheeks: false },
  },
  29: { // Ejderha
    c: { m: '#4fb58a', a: '#f2843f', w: '#eaf7d8', d: '#1f4a3a' }, g: ['aqua', 'coral', 'sand'], q: 3,
    p: [['w', 'M23 25C14 21 11 13 13 4C19 11 26 13 31 20z'], ['w', 'M49 25C58 21 61 13 59 4C53 11 46 13 41 20z'], ['a', 'M18 34L4 26L8 38L4 46L18 47z'], ['a', 'M54 34L68 26L64 38L68 46L54 47z'], ['a', 'M29 21L36 6L43 21z'],
      ['m', 'M36 17C52 17 58 28 56 40C54 55 47 64 36 64C25 64 18 55 16 40C14 28 20 17 36 17z'], ['w', dot(36, 53, 14, 8.5)], ['d', dot(31, 50, 1.7)], ['d', dot(41, 50, 1.7)]],
    f: { y: 36, dx: 8, m: 55, w: 6, mon: 'w', cheeks: false },
  },
  30: { // Tek boynuz
    c: { m: '#fff4fb', a: '#f2b134', b: '#e06fa8', w: '#b9a2f2' }, g: ['cream', 'sand', 'coral'], q: 0,
    p: [['m', 'M22 28L16 10L32 21z'], ['m', 'M50 28L56 10L40 21z'], ['m', 'M36 17C51 17 56 28 54 40C52 55 46 64 36 64C26 64 20 55 18 40C16 28 21 17 36 17z'], ['b', 'M36 14C54 9 66 24 62 40C61 47 64 50 60 55C50 52 53 40 48 32C44 27 37 25 36 14z'], ['w', 'M36 14C28 12 20 16 18 26C24 30 34 26 36 14z'], ['a', 'M31 18L36 0L41 18Q36 21 31 18z'], ['l', 'M33 12.5l5.5-2.5M32 17l8-3.5']],
    f: { y: 41, dx: 7, m: 52, w: 5 },
  },
  31: { // Uzaylı
    c: { m: '#9be07f', a: '#5b8f3f', b: '#ff8ad0', d: '#22302a', w: '#ffffff' }, g: ['aqua', 'cream', 'coral'], q: 6,
    p: [['T', 'M26 20C22 15 20 11 18 8'], ['T', 'M46 20C50 15 52 11 54 8'], ['b', dot(17, 7, 4.5)], ['b', dot(55, 7, 4.5)], ['m', 'M36 13C55 13 62 27 58 40C54 54 45 65 36 65C27 65 18 54 14 40C10 27 17 13 36 13z'],
      ['d', 'M33 44C25 45 18 39 19 31C27 30 34 36 33 44z'], ['d', 'M39 44C47 45 54 39 53 31C45 30 38 36 39 44z'], ['w', dot(25, 35.5, 2.2)], ['w', dot(47, 35.5, 2.2)]],
    f: { y: 38, m: 54, w: 4, eyes: false, cheeks: false },
  },
};

/** Seçme ekranının listesi. group: temel | deste kimliği | plus */
export const AVATARS = [
  ['Klasik 1', 'temel'], ['Klasik 2', 'temel'], ['Klasik 3', 'temel'], ['Klasik 4', 'temel'],
  ['Kedi', 'temel'], ['Köpek', 'temel'], ['Tilki', 'temel'], ['Baykuş', 'temel'],
  ['Panda', 'temel'], ['Tavşan', 'temel'], ['Kıvırcık', 'temel'], ['Eşarplı', 'temel'],
  ['Gözlüklü', 'temel'], ['Sakallı', 'temel'], ['Kasketli', 'temel'], ['Robot', 'temel'],
  ['Havlulu', 'ev-hali'], ['Kumanda', 'ev-hali'], ['Terlik', 'ev-hali'], ['Çaydanlık', 'ev-hali'],
  ['Bereli', 'yilbasi'], ['Geyik', 'yilbasi'], ['Kardan adam', 'yilbasi'], ['Çam ağacı', 'yilbasi'],
  ['Astronot', 'gelecek'], ['Kristal küre', 'gelecek'], ['Hayaldeki ev', 'gelecek'], ['Dede', 'gelecek'],
  ['Aslan', 'plus'], ['Ejderha', 'plus'], ['Tek boynuz', 'plus'], ['Uzaylı', 'plus'],
].map(([name, group], id) => ({ id, name, group }));

export const AVATAR_COUNT = AVATARS.length;
export const FREE_AVATAR_COUNT = AVATARS.filter((a) => a.group === 'temel').length;

export const avatarsOf = (group) => AVATARS.filter((a) => a.group === group);

/** Bilinmeyen numara (ör. daha yeni sürümden gelen) ücretsizlerden birine düşer, boş kalmaz. */
export function avatarId(k) {
  if (Number.isInteger(k) && k >= 0 && k < AVATAR_COUNT) return k;
  const n = Number.isInteger(k) ? k : 0;
  return ((n % FREE_AVATAR_COUNT) + FREE_AVATAR_COUNT) % FREE_AVATAR_COUNT;
}

/** Avatar açık mı? deckOpen: deste kimliği -> açık mı. plus: Plus ya da test modu. */
export function avatarUnlocked(k, { deckOpen = () => false, plus = false } = {}) {
  const { group } = AVATARS[avatarId(k)];
  if (group === 'temel') return true;
  return group === 'plus' ? !!plus : !!plus || !!deckOpen(group);
}

// ---------------------------------------------------------------- stil çiziciler

const INK = '#2a1912';
const GEO = { coral: '#ff6b4a', sand: '#f6c177', aqua: '#9ad1d4', cream: '#f6efe6' };

const shapeTag = (g, attrs) => (typeof g === 'string' ? `<path d="${g}" ${attrs}/>` : `<ellipse cx="${g[0]}" cy="${g[1]}" rx="${g[2]}" ry="${g[3]}" ${attrs}/>`);
const lineAttrs = (color, w) => `fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;

function face(f, { eye, mouth, cheek, big = false }) {
  const dx = f.dx ?? 7.5;
  const w = f.w ?? 6;
  let s = '';
  if (f.eyes !== false) {
    for (const x of [36 - dx, 36 + dx]) {
      if (big && !f.small) {
        s += `<ellipse cx="${x}" cy="${f.y}" rx="5" ry="5.8" fill="#ffffff"/><circle cx="${x + 0.8}" cy="${f.y + 0.8}" r="2.7" fill="#1d1a17"/>`;
      } else s += `<circle cx="${x}" cy="${f.y}" r="2.4" fill="${eye}"/>`;
    }
  }
  if (f.m && mouth) {
    s += big && f.mon !== 'd' && f.mon !== 'dm'
      ? `<path d="M${36 - w} ${f.m - 1}q${w} ${w + 1} ${w * 2} 0z" fill="#1d1a17"/>`
      : `<path d="M${36 - w} ${f.m}q${w} ${w * 0.75} ${w * 2} 0" ${lineAttrs(mouth, 2.2)}/>`;
  }
  if (cheek && f.cheeks !== false) s += [36 - dx - 4.5, 36 + dx + 4.5].map((x) => `<circle cx="${x}" cy="${f.y + 6}" r="3" fill="${cheek}" opacity="0.35"/>`).join('');
  return s;
}

// Defter: kâğıt daire, mürekkep kenar, doğal renkler
function charDoodle(ch, p) {
  const c = { w: '#fffaf4', d: '#3a2a22', b: '#3d5a98', a: '#8a4b2a', ...ch.c };
  const body = ch.p.map(([r, g]) => {
    if (r === 'l') return shapeTag(g, lineAttrs(INK, 1.8));
    if (r === 'r') return shapeTag(g, lineAttrs(INK, 2.2));
    if (r === 'T') return shapeTag(g, lineAttrs(INK, 7)) + shapeTag(g, lineAttrs(c.a, 3.4));
    return shapeTag(g, `fill="${c[r]}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"`);
  }).join('');
  const on = (r) => (r === 'd' || r === 'dm' || r === 'a' ? '#fffaf4' : INK);
  return `<circle cx="36" cy="38" r="33" fill="#fffaf4" stroke="${INK}" stroke-width="2.5"/>
    <g transform="translate(5.4 6) scale(.85)">${body}${face(ch.f, { eye: on(ch.f.on), mouth: on(ch.f.mon), cheek: p.acc })}</g>`;
}

// Tatlı Pop: kenarsız, dolgun, iri gözlü
function charBlob(ch) {
  const c = { w: '#ffffff', d: '#1d1a17', b: '#3b4cca', a: '#ff5fa2', ...ch.c };
  const body = ch.p.map(([r, g]) => {
    if (r === 'l') return shapeTag(g, lineAttrs('#1d1a17', 2.2)).replace('/>', ' opacity=".55"/>');
    if (r === 'r') return shapeTag(g, `fill="#ffffff" stroke="#1d1a17" stroke-width="2.6"`);
    if (r === 'T') return shapeTag(g, lineAttrs(c.a, 5));
    const pale = /^#f[4-f]f[4-f]f[4-f]$/i.test(c[r]); // beyaz parçalar beyaz kartta kaybolmasın
    return shapeTag(g, `fill="${c[r]}"${pale ? ' stroke="#b4bcec" stroke-width="1.6" stroke-linejoin="round"' : ''}`);
  }).join('');
  const light = (r) => (r === 'd' || r === 'dm' ? '#ffffff' : '#1d1a17');
  return `<g transform="translate(-1.08 -1.08) scale(1.03)">${body}${face(ch.f, { eye: light(ch.f.on), mouth: light(ch.f.mon), big: true })}</g>`;
}

// Gece Masası: koyu daire üstünde düz renkler, nokta gözler
function charGeo(ch) {
  const [m, a, b] = ch.g.map((n) => GEO[n]);
  const c = { m, a, b, w: ch.g[0] === 'cream' ? '#ffffff' : '#f6efe6', d: '#0b2c37' };
  const body = ch.p.map(([r, g]) => {
    if (r === 'l') return shapeTag(g, lineAttrs('#0f3d4c', 1.8));
    if (r === 'r') return shapeTag(g, lineAttrs('#0f3d4c', 2.4));
    if (r === 'T') return shapeTag(g, lineAttrs(c.a, 4));
    return shapeTag(g, `fill="${c[r]}"`);
  }).join('');
  const on = (r) => (r === 'd' ? '#f6efe6' : '#0f3d4c');
  return `<circle cx="36" cy="36" r="34" fill="#174f61" stroke="#2a6a80" stroke-width="2"/>
    <g transform="translate(6.48 5.6) scale(.82)">${body}${face(ch.f, { eye: on(ch.f.on), mouth: ch.f.mon === 'a' ? '#f6efe6' : null })}</g>`;
}

// İki #rrggbb rengi karıştırır; t = ikincinin payı
function mix(x, y, t) {
  const ch = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(ch(x, i) * (1 - t) + ch(y, i) * t).toString(16).padStart(2, '0')).join('');
}

// Akış ve Neon: degrade daire üstünde beyaz karakter, ayrıntılar aynı rengin açık tonları
function charGem(ch, k) {
  const id = `gm${k}`;
  const [c1, c2] = GEM[ch.q];
  const ink = mix(c1, '#1b1640', 0.72);
  const c = { m: '#ffffff', a: mix(c2, '#ffffff', 0.42), b: mix(c1, '#ffffff', 0.35), w: mix(c1, '#ffffff', 0.82), d: ink };
  const body = ch.p.map(([r, g]) => {
    if (r === 'l') return shapeTag(g, lineAttrs(ink, 1.8)).replace('/>', ' opacity=".7"/>');
    if (r === 'r') return shapeTag(g, lineAttrs(ink, 2.4));
    if (r === 'T') return shapeTag(g, lineAttrs(c.a, 4.6));
    return shapeTag(g, `fill="${c[r]}"`);
  }).join('');
  const on = (r) => (r === 'd' ? '#ffffff' : ink);
  return `${gemDefs(id, [c1, c2])}
    <circle cx="36" cy="36" r="34" fill="url(#${id})"/>
    <ellipse cx="25" cy="14" rx="9" ry="4.5" fill="#ffffff" opacity=".2"/>
    <g transform="translate(6.48 5.6) scale(.82)">${body}${face(ch.f, { eye: on(ch.f.on), mouth: on(ch.f.mon) })}</g>`;
}

/**
 * @param {'doodle'|'blob'|'geo'|'gem'} style  temanın avatar stili
 * @param {number} k  avatar numarası (AVATARS sırası)
 * @param {object} p  tema renkleri (palette)
 */
export function avatarSvg(style, k, p) {
  const i = avatarId(k);
  const ch = CHARS[i];
  let body;
  if (!ch) body = style === 'blob' ? blob(i) : style === 'geo' ? geo(i) : style === 'gem' ? gem(i) : doodle(i, p);
  else body = style === 'blob' ? charBlob(ch) : style === 'geo' ? charGeo(ch) : style === 'gem' ? charGem(ch, i) : charDoodle(ch, p);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72">${body}</svg>`;
}
