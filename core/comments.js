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
    '{aGen} kafasındaki {b} ile gerçekteki {b} birebir aynı.',
    '{a}, {bGen} cevaplarını {b} daha yazmadan biliyordu.',
    '{b} sır saklamak istiyorsa {aDat} hiçbir şey anlatmasın.',
    '{a}, {bGen} biyografisini yazabilir. İzinsiz.',
    '{a} soruları değil, doğrudan {bAcc} okuyor.',
    '{a}, {bAcc} on yıllık komşusu gibi cevapladı.',
    '{b} hakkında bir şey merak eden önce {aDat} sorsun.',
    '{a}, {bGen} kafasında kira ödemeden oturuyor.',
  ],
  cogu: [
    '{a}, {bAcc} iyi tanıyor; arada bir sürpriz kalmış.',
    '{a} neredeyse tam isabet. {b} biraz gizem saklıyor.',
    '{a}, {bAcc} tanıyor ama {b} hâlâ şaşırtabiliyor.',
    '{a} için {b} okunaklı bir kitap, sadece birkaç sayfası eksik.',
    '{a}, {bAcc} büyük ölçüde çözmüş. Kalan kısım bir sonraki oyuna.',
    '{aGen} kafasındaki {b} gerçeğe çok yakın, birkaç detay eksik.',
    '{a}, {bAcc} iyi okuyor ama son sayfaları atlamış.',
    '{a}, {b} konusunda sağlam. Bir iki soru sürpriz yumurta çıktı.',
    '{a}, {bAcc} tanıyor; {b} yine de birkaç kozunu saklamış.',
    '{a} için {b} tanıdık bir şarkı, sadece birkaç sözü karışık.',
    '{a}, {b} konusunda yüksek lisansı bitirmiş, doktora kalmış.',
    '{a} çoğu zaman tutturdu. {b} birkaç kez kıl payı kaçtı.',
  ],
  yari: [
    '{a} ile {b} arasında bir kahve borcu var.',
    '{a}, {bAcc} yarı yarıya çözmüş. Öbür yarısı bu akşamın konusu.',
    '{a}, {b} konusunda yazı tura atıyor gibi.',
    '{a} ile {b} tanışıyor ama tanışma faslı daha bitmemiş.',
    '{a}, {bAcc} tanıyor sayılır. Sayılır.',
    '{aGen} kafasındaki {b} ile gerçekteki {b} yarı yarıya örtüşüyor.',
    '{a}, {bAcc} bazen tam biliyor, bazen hiç. Tam bir sürpriz kutusu.',
    '{a} için {b} hem tanıdık hem yabancı.',
    '{a}, {b} hakkında yarım yamalak biliyor. Tamamlamaya bir akşam yemeği yeter.',
    '{a}, {bAcc} tanıyor ama arada başka biriyle karıştırıyor.',
    '{a}, {bGen} yarısını çözdü, öbür yarısını uydurdu.',
  ],
  az: [
    '{a}, {bAcc} pek çözememiş. Biraz daha sohbet şart.',
    '{a} için {b} hâlâ bir bilmece.',
    '{a}, {b} hakkındaki tahminlerinde hayal gücünü serbest bırakmış.',
    '{a}, {bAcc} bir de çay eşliğinde dinlemeli.',
    '{aGen} kafasındaki {b}, gerçekteki {bDat} pek benzemiyor.',
    '{a}, {bAcc} uzaktan tanıyor. Epey uzaktan.',
    '{a}, {b} hakkında tahmin değil, roman yazdı.',
    '{a}, {bAcc} sosyal medyadan tanıyor gibi.',
    '{a} için {b} hâlâ yüklenen bir sayfa.',
    '{a}, {bAcc} birkaç kez ıskaladı. Ama hepsi sevimli ıskalar.',
    '{a}, {bGen} hayatını bir dizinin özetinden izlemiş gibi.',
    '{a} ile {b} aynı odada ama farklı kanallarda.',
  ],
  hic: [
    '{a}, {bAcc} az önce asansörde tanışmış gibi cevapladı.',
    '{aGen} kafasındaki {b} başka biri galiba.',
    '{a}, {b} hakkında tek bir şeyi bile tutturamadı. Bu da bir rekor.',
    '{b}, {aGen} radarına hiç girmemiş.',
    '{a} ile {b} yeniden tanışsa iyi olur. Herkese çay.',
    '{a}, {bAcc} ilk kez bu akşam görüyormuş gibi cevapladı.',
    '{aGen} kafasındaki {b} ile gerçekteki {b} hiç tanışmamış.',
    '{a} ile {b}: aynı odada iki yabancı.',
    '{a}, {b} hakkındaki her soruda başka birini anlattı.',
    '{a}, {bAcc} komşunun misafiri sanıyor olabilir.',
    '{a} için {b} çözülmemiş bir dosya.',
    '{a}, {bAcc} tanıyor mu, yoksa sadece adını mı biliyor?',
    '{a}, {b} hakkında sıfır çekti. Tutarlılık takdire şayan.',
    '{a}, {bAcc} kalabalıkta görse tanır mıydı, emin değiliz.',
    '{a}, {b} sorularında yanlış odaya girmiş gibi.',
  ],
};

export const COUPLE_LINES = {
  hepsi: [
    '{a}, {bAcc} gözlerinden okuyor.',
    '{a} için {b} hiç sır değil.',
    '{a}, {bAcc} ezbere biliyor. Bu kadarı tatlı bir korku.',
    '{aGen} kafasındaki {b} ile gerçekteki {b} aynı kişi. Tebrikler.',
    '{a}, {bGen} cümlesini o daha başlamadan bitirir.',
    '{b}, {aAcc} şaşırtmak istiyorsa işi çok zor.',
    '{a}, {bAcc} kendisinden bile iyi biliyor.',
    '{a} bu oyunda {bGen} kafasına taşınmış.',
  ],
  cogu: [
    '{a}, {bAcc} iyi tanıyor; küçük sürprizler işin tuzu biberi.',
    '{a} neredeyse her şeyi bildi. {b} birkaç sırrını saklamayı başarmış.',
    '{aGen} kafasındaki {b} neredeyse gerçeği. Birkaç rötuş kalmış.',
    '{a}, {bAcc} iyi biliyor; {b} yine de gizemini korumuş.',
    '{a} çoğunu bildi. Kalanlar için bir akşam yürüyüşü yeter.',
    '{a}, {bAcc} iyi tanıyor ama {b} hâlâ şaşırtmayı biliyor.',
  ],
  yari: [
    '{a}, {bAcc} yarı yarıya biliyor. Bu akşam {b} anlatsın, {a} dinlesin.',
    '{a} ile {b} arasında konuşulacak çok şey var, ne güzel.',
    '{aGen} kafasındaki {b} ile gerçekteki {b} yarı yarıya anlaşıyor.',
    '{a}, {bAcc} bazen tam isabetle, bazen tahminle tanıyor.',
    '{a} ile {b} için güzel haber: keşfedilecek daha çok şey var.',
    '{a}, {b} konusunda yarı yolda. Gerisi bir kahve sohbeti.',
  ],
  az: [
    '{a}, {bAcc} biraz daha dinlemeli. Bizim Defter yardıma koşuyor.',
    '{a} için {b} hâlâ keşfedilecek bir harita.',
    '{aGen} kafasındaki {b}, gerçekteki {bDat} pek benzemiyor.',
    '{a}, {b} hakkında tahmin yürüttü, {b} gülümsedi.',
    '{a}, {bAcc} yeniden keşfetmeye hazır görünüyor.',
    '{a}, {bAcc} sosyal medyadan tanıyor gibi. Neyse ki yanında.',
  ],
  hic: [
    '{a}, {bAcc} bu akşam yeniden tanıyacak. İyi haber: defter doldu.',
    '{aGen} tahminleri yaratıcıydı ama {b} ile pek ilgisi yoktu.',
    '{a}, {bAcc} az önce asansörde tanışmış gibi cevapladı.',
    '{aGen} kafasındaki {b} ile gerçekteki {b} hiç tanışmamış.',
    '{a} bu akşam {bAcc} baştan tanıyacak. Romantik bir başlangıç.',
    '{a}, {b} hakkında tek bir şeyi bile tutturamadı. Defter dolu, kalp de.',
  ],
};

export const SPECIAL_LINES = {
  mutual: [
    '{a} ile {b} aynı kafa ikilisi. Bundan sonra ayrı takımlarda oynamaları şart.',
    '{a} ile {b} birbirini tam okudu. Gerisi kıskançlıktan konuşuyor.',
    '{a} ile {b} aynı frekansta yayın yapıyor.',
    '{a} ile {b} arasında sır kalmamış. Biraz şüpheli.',
    '{a} ile {b} birbirinin cümlesini tamamlayacak seviyede.',
    '{a} ile {b}: aynı beyin, iki telefon.',
    '{a} ile {b} birbirinin kafasının içinde yaşıyor.',
    '{a} ile {b} arasında kelimeye gerek yok.',
    '{aGen} kafasındaki {b} ile {bGen} kafasındaki {a} gerçeğin ta kendisi.',
    '{a} ile {b} karşılıklı tam puan. Odanın geri kalanı not alsın.',
    '{a} ile {b} birbirine bakıp cevaplıyor gibi. Kopya şüphesi var.',
  ],
  oneSided: [
    '{a}, {bAcc} ezbere biliyor; {b} ise {aAcc} hâlâ çözmeye çalışıyor.',
    '{a}, {b} konusunda uzman. {b}, {a} konusunda acemi.',
    '{a}, {bAcc} çok iyi tanıyor. {b}, {aAcc} biraz daha merak etmeli.',
    '{a} için {b} açık kitap, {b} için {a} kilitli günlük.',
    '{aGen} kafasındaki {b} gerçeğin aynısı, {bGen} kafasındaki {a} ise hayal ürünü.',
    'Tek yönlü bir yol: {a}, {bAcc} biliyor, {b} ise {aAcc} pek bilmiyor.',
    '{a}, {bAcc} ezbere biliyor. {b}, {aDat} bir kahve ısmarlayıp dinlemeli.',
  ],
};

// Yorumu o oyundaki gerçek bir cevaba bağlayan ikinci cümle. Özne bir önceki cümlenin öznesi ({a}).
export const EVIDENCE_LINES = {
  hit: [
    '{a}, {bGen} “{correct}” cevabını bile bildi.',
    '{a}, {bGen} “{correct}” cevabını hiç duraksamadan tutturdu.',
    'Kanıt: {a}, {bGen} “{correct}” cevabını bildi.',
    '{a}, {bGen} “{correct}” cevabını şıp diye bildi.',
    '{a}, {bGen} “{correct}” cevabını da biliyordu, şaşıran olmadı.',
  ],
  miss: [
    '{a} “{guess}” dedi, {bGen} cevabı “{correct}”.',
    '{a}, {bGen} “{correct}” cevabına “{guess}” dedi.',
    'Mesela {a} “{guess}” dedi, doğrusu “{correct}”.',
    '{a} “{guess}” sandı, {b} ise “{correct}” demişti.',
    '{a}, {bGen} cevabını “{guess}” sanıyordu, meğer “{correct}”.',
  ],
};

export const AWARD_LINES = {
  detective: { title: 'Dedektif', line: '{a} herkesi en iyi tanıyan kişi: {n} doğru tahmin.' },
  openBook: { title: 'Açık Kitap', line: '{a} odadaki en kolay okunan kişi: {n} tahmin tuttu.' },
  mystery: { title: 'Gizem Kutusu', line: '{a} kimseye kendini ele vermedi: hakkında yalnız {n} tahmin tuttu.' },
  pair: { title: 'Aynı Kafa İkilisi', line: '{a} ile {b} birbirini en iyi bilen ikili: {n} isabet.' },
  confidentVictim: { title: 'Eminim’in Kurbanı', line: '{a} "Eminim" dedi, emin olmamalıydı.', withAnswer: '{a} “{guess}” için "Eminim" dedi, doğrusu “{correct}”.' },
};

export function fill(template, a, b, extra = {}) {
  const map = {
    ...extra,
    a, b: b ?? '',
    aGen: genitive(a), aAcc: accusative(a), aDat: dative(a),
    bGen: b ? genitive(b) : '', bAcc: b ? accusative(b) : '', bDat: b ? dative(b) : '',
  };
  const s = template.replace(/\{(aGen|aAcc|aDat|bGen|bAcc|bDat|correct|guess|n|a|b)\}/g, (_, k) => map[k] ?? '');
  return s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
}

function picker(seed) {
  const rand = rng((seed >>> 0) ^ 0x5bd1e995);
  const used = new Set();
  // "kafasındaki ... gerçekteki" kalıbı bir oyunda en çok bir kez çıksın
  const family = (t) => (t.includes('kafasındaki') ? 'kafa' : t);
  return (list) => {
    const fresh = list.filter((t) => !used.has(t) && !used.has(family(t)));
    const unused = list.filter((t) => !used.has(t));
    const from = fresh.length ? fresh : unused.length ? unused : list;
    const t = from[Math.floor(rand() * from.length)];
    used.add(t);
    used.add(family(t));
    return t;
  };
}

const clip = (t, max = 28) => {
  const s = String(t ?? '').replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s;
};
const TYPE_RANK = { f: 0, c: 1, b: 2 };

/**
 * Oyun satırlarından "kanıt" listesi: kim kimin hangi sorusuna ne dedi.
 * Grup satırları (guesses dizisi) ve çift satırları (target, guess) desteklenir.
 * @returns {{a:number,b:number,type:string,correct:string,guess:string,match:boolean,confident:boolean,id:string}[]}
 */
export function evidenceFrom(rows) {
  const out = [];
  (rows || []).forEach((r, i) => {
    if (!r || r.void || !r.correct) return;
    if (Array.isArray(r.guesses)) {
      for (const g of r.guesses) {
        if (!g.guess) continue;
        out.push({ a: g.idx, b: r.target, type: r.type, correct: r.correct, guess: g.guess, match: !!g.match, confident: !!g.confident, id: `${i}:${g.idx}` });
      }
    } else if (typeof r.target === 'number' && r.guess) {
      out.push({ a: 1 - r.target, b: r.target, type: r.type, correct: r.correct, guess: r.guess, match: !!r.match, confident: !!r.confident, id: `${i}` });
    }
  });
  return out;
}

function evidencePicker(evidence, seed, players) {
  const rand = rng((seed >>> 0) ^ 0x68e31da4);
  const used = new Set();
  const linePick = picker((seed >>> 0) ^ 0x1b873593);
  return (a, b, want) => {
    const pool = evidence.filter((e) => e.a === a && e.b === b && e.match === (want === 'hit') && !used.has(e.id));
    if (!pool.length) return '';
    // Evet/Hayır doğrusu kanıt olarak zayıf: isabette yalnız seçenekli/serbest
    const usable = want === 'hit' ? pool.filter((e) => e.type !== 'b') : pool;
    if (!usable.length) return '';
    const best = Math.min(...usable.map((e) => TYPE_RANK[e.type] ?? 3));
    const top = usable.filter((e) => (TYPE_RANK[e.type] ?? 3) === best);
    const e = top[Math.floor(rand() * top.length)];
    used.add(e.id);
    return fill(linePick(EVIDENCE_LINES[want]), players[a], players[b], { correct: clip(e.correct), guess: clip(e.guess) });
  };
}

const WANT = { hepsi: 'hit', cogu: 'hit', mutual: 'hit', oneSided: 'hit', yari: 'miss', az: 'miss', hic: 'miss' };
const withEvidence = (text, ev) => (ev ? `${text.trim()} ${ev}` : text.trim());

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
export function highlights({ players, knows, seed, mode = 'group', max = 4, rows = null }) {
  const pick = picker(seed);
  const ev = evidencePicker(evidenceFrom(rows), seed, players);
  const proof = (a, b, kind) => (WANT[kind] ? ev(a, b, WANT[kind]) : '');
  const n = players.length;
  const out = [];
  if (mode === 'couple' || n === 2) {
    for (const [a, b] of [[0, 1], [1, 0]]) {
      const k = knows[a][b];
      const text = pairLine(players[a], players[b], k.correct, k.total, { mode: 'couple', pick });
      const kind = band(k.correct, k.total);
      if (text) out.push({ a, b, kind, text: withEvidence(text, proof(a, b, kind)) });
    }
    return out;
  }

  const usedPairs = new Set();
  const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  // 1) karşılıklı tam isabet
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    if (band(knows[a][b].correct, knows[a][b].total) === 'hepsi' && band(knows[b][a].correct, knows[b][a].total) === 'hepsi') {
      if (out.filter((x) => x.kind === 'mutual').length >= 2) continue;
      out.push({ a, b, kind: 'mutual', text: withEvidence(fill(pick(SPECIAL_LINES.mutual), players[a], players[b]), proof(a, b, 'mutual')) });
      usedPairs.add(key(a, b));
    }
  }
  // 2) tek taraflı
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    if (a === b || usedPairs.has(key(a, b))) continue;
    const ab = knows[a][b], ba = knows[b][a];
    if (out.some((x) => x.kind === 'oneSided')) break;
    if (ab.total && ba.total && ab.correct / ab.total >= 0.67 && ba.correct / ba.total <= 0.34) {
      out.push({ a, b, kind: 'oneSided', text: withEvidence(fill(pick(SPECIAL_LINES.oneSided), players[a], players[b]), proof(a, b, 'oneSided')) });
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
    out.push({ a: r.a, b: r.b, kind: r.k, text: withEvidence(pairLine(players[r.a], players[r.b], knows[r.a][r.b].correct, knows[r.a][r.b].total, { pick }), proof(r.a, r.b, r.k)) });
    usedPairs.add(key(r.a, r.b));
  }
  return out.slice(0, max);
}

/** Grup ödülleri, group.summarize() çıktısından. */
export function awardLines(summary) {
  const out = [];
  const P = summary.players;
  const { detective, openBook, mystery, pair, confidentVictim } = summary.awards;
  const n = (x) => `${x.correct}/${x.total}`;
  if (detective) out.push({ id: 'detective', title: AWARD_LINES.detective.title, text: fill(AWARD_LINES.detective.line, P[detective.idx], '', { n: n(detective) }) });
  if (openBook) out.push({ id: 'openBook', title: AWARD_LINES.openBook.title, text: fill(AWARD_LINES.openBook.line, P[openBook.idx], '', { n: n(openBook) }) });
  if (mystery) out.push({ id: 'mystery', title: AWARD_LINES.mystery.title, text: fill(AWARD_LINES.mystery.line, P[mystery.idx], '', { n: n(mystery) }) });
  if (pair) out.push({ id: 'pair', title: AWARD_LINES.pair.title, text: fill(AWARD_LINES.pair.line, P[pair.a], P[pair.b], { n: n(pair) }) });
  if (confidentVictim) {
    const e = evidenceFrom(summary.rows).find((x) => x.a === confidentVictim.idx && x.confident && !x.match);
    const text = e
      ? fill(AWARD_LINES.confidentVictim.withAnswer, P[confidentVictim.idx], '', { guess: clip(e.guess), correct: clip(e.correct) })
      : fill(AWARD_LINES.confidentVictim.line, P[confidentVictim.idx]);
    out.push({ id: 'confidentVictim', title: AWARD_LINES.confidentVictim.title, text });
  }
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
