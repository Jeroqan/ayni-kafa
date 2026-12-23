// Oyun sonu esprili yorumlar: kim kimi ne kadar tanıyor.
// Cümleler telefonda yazılı; sunucu ya da yapay zekâ gerekmez.
// Cümle oyunun tohumuyla seçilir, böylece odadaki herkes aynı yorumu görür.
//
// Kural: ortamı ısıtır, kimseyi küçümsemez. Grup havuzunda aşk ya da ilişki iması yok
// (arkadaşlar ve aile de oynuyor); çift havuzu daha romantik.

import { rng, genitive, dative } from './engine.js';

const BACK = 'aıou', FRONT = 'eiöü', VOWELS = BACK + FRONT;
function lastVowel(name) {
  const s = String(name).toLocaleLowerCase('tr');
  for (let i = s.length - 1; i >= 0; i--) if (VOWELS.includes(s[i])) return s[i];
  return 'e';
}
function endsWithVowel(name) {
  return VOWELS.includes(String(name).toLocaleLowerCase('tr').slice(-1));
}
/** -i hâli: "Ayşe" -> "Ayşe'yi", "Can" -> "Can'ı", "Umut" -> "Umut'u", "Gül" -> "Gül'ü" */
export function accusative(name) {
  const v = { a: 'ı', ı: 'ı', o: 'u', u: 'u', e: 'i', i: 'i', ö: 'ü', ü: 'ü' }[lastVowel(name)];
  return `${name}'${endsWithVowel(name) ? 'y' : ''}${v}`;
}

/** Sonuç dilimi: hepsi, cogu, yari, az, hic */
export function band(correct, total) {
  if (!total) return null;
  if (correct === total) return 'hepsi';
  if (correct === 0) return 'hic';
  const r = correct / total;
  if (r >= 0.6) return 'cogu';
  if (r >= 0.34) return 'yari';
  return 'az';
}

// {a} tahmin eden, {b} tahmin edilen. Ekli biçimler: {aGen} {bGen} (-in), {aAcc} {bAcc} (-i), {aDat} {bDat} (-e)
export const GROUP_LINES = {
  hepsi: [
    '{a}, {bGen} aklını okuyor. Biraz ürkütücü.',
    '{a} için {b} açık kitap.',
    '{a}, {bAcc} ezbere biliyor. Sınav olsa tam puan.',
    '{b} ne düşünse {a} bir adım önde.',
    '{a} ile {b} arasında kablosuz bağlantı var.',
    '{a}, {bAcc} kendisinden iyi tanıyor olabilir.',
  ],
  cogu: [
    '{a}, {bAcc} iyi tanıyor; arada bir sürpriz kalmış.',
    '{a} neredeyse tam isabet. {b} biraz gizem saklıyor.',
    '{a}, {bAcc} tanıyor ama {b} hâlâ şaşırtabiliyor.',
    '{a} için {b} okunaklı bir kitap, sadece birkaç sayfası eksik.',
    '{a}, {bAcc} büyük ölçüde çözmüş. Kalan kısım bir sonraki oyuna.',
  ],
  yari: [
    '{a} ile {b} arasında bir kahve borcu var.',
    '{a}, {bAcc} yarı yarıya çözmüş. Öbür yarısı bu akşamın konusu.',
    '{a}, {b} konusunda yazı tura atıyor gibi.',
    '{a} ile {b} tanışıyor ama tanışma faslı daha bitmemiş.',
    '{a}, {bAcc} tanıyor sayılır. Sayılır.',
  ],
  az: [
    '{a}, {bAcc} pek çözememiş. Biraz daha sohbet şart.',
    '{a} için {b} hâlâ bir bilmece.',
    '{a}, {b} hakkındaki tahminlerinde hayal gücünü serbest bırakmış.',
    '{a}, {bAcc} bir de çay eşliğinde dinlemeli.',
  ],
  hic: [
    '{a}, {bAcc} az önce asansörde tanışmış gibi cevapladı.',
    '{aGen} kafasındaki {b} başka biri galiba.',
    '{a}, {b} hakkında tek bir şeyi bile tutturamadı. Bu da bir rekor.',
    '{b}, {aGen} radarına hiç girmemiş.',
    '{a} ile {b} yeniden tanışsa iyi olur. Herkese çay.',
  ],
};

export const COUPLE_LINES = {
  hepsi: [
    '{a}, {bAcc} gözlerinden okuyor.',
    '{a} için {b} hiç sır değil.',
    '{a}, {bAcc} ezbere biliyor. Bu kadarı tatlı bir korku.',
  ],
  cogu: [
    '{a}, {bAcc} iyi tanıyor; küçük sürprizler işin tuzu biberi.',
    '{a} neredeyse her şeyi bildi. {b} birkaç sırrını saklamayı başarmış.',
  ],
  yari: [
    '{a}, {bAcc} yarı yarıya biliyor. Bu akşam {b} anlatsın, {a} dinlesin.',
    '{a} ile {b} arasında konuşulacak çok şey var, ne güzel.',
  ],
  az: [
    '{a}, {bAcc} biraz daha dinlemeli. Bizim Defter yardıma koşuyor.',
    '{a} için {b} hâlâ keşfedilecek bir harita.',
  ],
  hic: [
    '{a}, {bAcc} bu akşam yeniden tanıyacak. İyi haber: defter doldu.',
    '{aGen} tahminleri yaratıcıydı ama {b} ile pek ilgisi yoktu.',
  ],
};

export const SPECIAL_LINES = {
  mutual: [
    '{a} ile {b} aynı kafa ikilisi. Bundan sonra ayrı takımlarda oynamaları şart.',
    '{a} ile {b} birbirini tam okudu. Gerisi kıskançlıktan konuşuyor.',
    '{a} ile {b} aynı frekansta yayın yapıyor.',
    '{a} ile {b} arasında sır kalmamış. Biraz şüpheli.',
    '{a} ile {b} birbirinin cümlesini tamamlayacak seviyede.',
  ],
  oneSided: [
    '{a}, {bAcc} ezbere biliyor; {b} ise {aAcc} hâlâ çözmeye çalışıyor.',
    '{a}, {b} konusunda uzman. {b}, {a} konusunda acemi.',
    '{a}, {bAcc} çok iyi tanıyor. {b}, {aAcc} biraz daha merak etmeli.',
  ],
};

export const AWARD_LINES = {
  detective: { title: 'Dedektif', line: '{a} herkesi en iyi tanıyan kişi.' },
  openBook: { title: 'Açık Kitap', line: '{a} odadaki en kolay okunan kişi.' },
  mystery: { title: 'Gizem Kutusu', line: '{a} kimseye kendini ele vermedi.' },
  pair: { title: 'Aynı Kafa İkilisi', line: '{a} ile {b} birbirini en iyi bilen ikili.' },
  confidentVictim: { title: 'Eminim’in Kurbanı', line: '{a} "Eminim" dedi, emin olmamalıydı.' },
};

export function fill(template, a, b) {
  const map = {
    a, b: b ?? '',
    aGen: genitive(a), aAcc: accusative(a), aDat: dative(a),
    bGen: b ? genitive(b) : '', bAcc: b ? accusative(b) : '', bDat: b ? dative(b) : '',
  };
  const s = template.replace(/\{(aGen|aAcc|aDat|bGen|bAcc|bDat|a|b)\}/g, (_, k) => map[k]);
  return s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
}

function picker(seed) {
  const rand = rng((seed >>> 0) ^ 0x5bd1e995);
  const used = new Set();
  return (list) => {
    const fresh = list.filter((t) => !used.has(t));
    const from = fresh.length ? fresh : list;
    const t = from[Math.floor(rand() * from.length)];
    used.add(t);
    return t;
  };
}

/**
 * Bir yön için yorum: a, b'yi ne kadar tanıyor.
 */
export function pairLine(a, b, correct, total, { mode = 'group', pick } = {}) {
  const k = band(correct, total);
  if (!k) return null;
  const lines = (mode === 'couple' ? COUPLE_LINES : GROUP_LINES)[k];
  return fill((pick || ((l) => l[0]))(lines), a, b);
}

/**
 * Oyun sonu yorumları.
 * @param {object} o
 * @param {string[]} o.players
 * @param {{correct:number,total:number}[][]} o.knows  knows[a][b]
 * @param {number} o.seed
 * @param {'group'|'couple'} [o.mode]
 * @param {number} [o.max]  grupta gösterilecek en çok yorum
 * @returns {{a:number,b:number,kind:string,text:string}[]}
 */
export function highlights({ players, knows, seed, mode = 'group', max = 4 }) {
  const pick = picker(seed);
  const n = players.length;
  const out = [];
  if (mode === 'couple' || n === 2) {
    for (const [a, b] of [[0, 1], [1, 0]]) {
      const k = knows[a][b];
      const text = pairLine(players[a], players[b], k.correct, k.total, { mode: 'couple', pick });
      if (text) out.push({ a, b, kind: band(k.correct, k.total), text });
    }
    return out;
  }

  const usedPairs = new Set();
  const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  // 1) karşılıklı tam isabet
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    if (band(knows[a][b].correct, knows[a][b].total) === 'hepsi' && band(knows[b][a].correct, knows[b][a].total) === 'hepsi') {
      if (out.filter((x) => x.kind === 'mutual').length >= 2) continue;
      out.push({ a, b, kind: 'mutual', text: fill(pick(SPECIAL_LINES.mutual), players[a], players[b]) });
      usedPairs.add(key(a, b));
    }
  }
  // 2) tek taraflı
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    if (a === b || usedPairs.has(key(a, b))) continue;
    const ab = knows[a][b], ba = knows[b][a];
    if (out.some((x) => x.kind === 'oneSided')) break;
    if (ab.total && ba.total && ab.correct / ab.total >= 0.67 && ba.correct / ba.total <= 0.34) {
      out.push({ a, b, kind: 'oneSided', text: fill(pick(SPECIAL_LINES.oneSided), players[a], players[b]) });
      usedPairs.add(key(a, b));
    }
  }
  // 3) uç sonuçlar önce (hepsi, hiç), sonra diğerleri
  const order = { hepsi: 0, hic: 1, az: 2, cogu: 3, yari: 4 };
  const rest = [];
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    if (a === b || usedPairs.has(key(a, b))) continue;
    const k = band(knows[a][b].correct, knows[a][b].total);
    if (k) rest.push({ a, b, k });
  }
  const rand = rng((seed >>> 0) ^ 0x2545f491);
  rest.forEach((r) => { r.r = rand(); });
  rest.sort((x, y) => order[x.k] - order[y.k] || x.r - y.r);
  for (const r of rest) {
    if (out.length >= max) break;
    if (usedPairs.has(key(r.a, r.b))) continue;
    out.push({ a: r.a, b: r.b, kind: r.k, text: pairLine(players[r.a], players[r.b], knows[r.a][r.b].correct, knows[r.a][r.b].total, { pick }) });
    usedPairs.add(key(r.a, r.b));
  }
  return out.slice(0, max);
}

/** Grup ödülleri, group.summarize() çıktısından. */
export function awardLines(summary) {
  const out = [];
  const P = summary.players;
  const { detective, openBook, mystery, pair, confidentVictim } = summary.awards;
  if (detective) out.push({ id: 'detective', title: AWARD_LINES.detective.title, text: fill(AWARD_LINES.detective.line, P[detective.idx]) });
  if (openBook) out.push({ id: 'openBook', title: AWARD_LINES.openBook.title, text: fill(AWARD_LINES.openBook.line, P[openBook.idx]) });
  if (mystery) out.push({ id: 'mystery', title: AWARD_LINES.mystery.title, text: fill(AWARD_LINES.mystery.line, P[mystery.idx]) });
  if (pair) out.push({ id: 'pair', title: AWARD_LINES.pair.title, text: fill(AWARD_LINES.pair.line, P[pair.a], P[pair.b]) });
  if (confidentVictim) out.push({ id: 'confidentVictim', title: AWARD_LINES.confidentVictim.title, text: fill(AWARD_LINES.confidentVictim.line, P[confidentVictim.idx]) });
  return out;
}

/** Çift oyunu için iki yönlü sayım (engine.js durumundan). */
export function coupleKnows(state) {
  const knows = [[{ correct: 0, total: 0 }, { correct: 0, total: 0 }], [{ correct: 0, total: 0 }, { correct: 0, total: 0 }]];
  for (const r of state.rounds) {
    if (!r.guess) continue;
    const guesser = 1 - r.target;
    knows[guesser][r.target].total += 1;
    if (r.match) knows[guesser][r.target].correct += 1;
  }
  return knows;
}
