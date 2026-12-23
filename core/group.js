// Aynı Kafa grup motoru (3-8 kişi, odada her telefon bir oyuncu).
// Saf fonksiyonlar, durum düz JSON. Çift motoru (engine.js) değişmeden kalır.
//
// Her soruda bir kişi "sahnede": kendi cevabını verir, diğer herkes onu tahmin eder.
// Sahne sırayla döner. Cevaplar aynı anda açılır (reveal), serbest cevapta yazımı
// tutmayan tahminleri sahnedeki kişi işaretler (judge), sonra next().
//
// Puan: doğru tahmin 1 puan, Eminim jetonuyla 2. Sahnedeki kişi, onu bilen her kişi için 1 puan.
// Eminim jetonu her oyuncuda oyunda bir kez.

import { DECKS, findQuestion } from './decks.js';
import { rng, normalize, render, answerLabel } from './engine.js';

// Gruba uygun desteler (Ev Hali ve Gelecek Planları çifte özel).
export const GROUP_DECKS = ['temel', 'yilbasi'];
export const MAX_PLAYERS = 8;

/** 3-4 kişide herkes 3 kez, 5-8 kişide 2 kez sahneye çıkar. */
export function groupLength(n) {
  return n <= 4 ? n * 3 : n * 2;
}

function shuffle(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function validAnswer(question, answer) {
  if (!answer) return false;
  if (question.type === 'f') return typeof answer.text === 'string' && answer.text.trim().length > 0;
  return Number.isInteger(answer.i) && answer.i >= 0 && answer.i < question.options.length;
}

/**
 * @param {object} o
 * @param {string[]} o.players  oyuncu adları (2-8), odadaki sıraya göre
 * @param {string[]} o.deckIds
 * @param {number} o.seed
 */
export function createGroupGame({ players, deckIds, seed = Date.now() }) {
  if (!players || players.length < 2 || players.length > MAX_PLAYERS) throw new Error('2 ile 8 oyuncu gerekli');
  const names = players.map((p) => String(p).trim());
  if (names.some((n) => !n)) throw new Error('Oyuncu adları boş olamaz');
  if (new Set(names.map(normalize)).size !== names.length) throw new Error('Oyuncu adları farklı olmalı');
  const ids = (deckIds || []).filter((d) => GROUP_DECKS.includes(d) && DECKS[d]);
  const rand = rng(seed);
  const pool = shuffle(ids.flatMap((d) => DECKS[d].questions.map((q) => q.id)), rand);
  const total = groupLength(names.length);
  if (pool.length < total) throw new Error('Destede yeterli soru yok');
  const rounds = [];
  for (let i = 0; i < total; i++) {
    rounds.push({ qid: pool.shift(), target: i % names.length, result: null, points: names.map(() => 0), void: false });
  }
  return {
    v: 1,
    kind: 'group',
    seed,
    players: names,
    active: names.map(() => true),
    deckIds: ids,
    rounds,
    pool,
    index: 0,
    phase: 'answer',
    confidentUsed: names.map(() => false),
    scores: names.map(() => 0),
    passes: 0,
  };
}

export function current(state) {
  const round = state.rounds[state.index];
  if (!round) return null;
  const question = findQuestion(round.qid);
  const targetName = state.players[round.target];
  return { round, question, target: round.target, targetName, text: render(question.text, targetName), number: state.index + 1, total: state.rounds.length };
}

function setRound(state, patch, extra = {}) {
  const rounds = state.rounds.slice();
  rounds[state.index] = { ...rounds[state.index], ...patch };
  return { ...state, rounds, ...extra };
}

/** Pas: soru yenisiyle değişir. Yalnız cevaplar açılmadan önce. */
export function pass(state) {
  if (state.phase !== 'answer') throw new Error('Pas yalnız soru başında geçilebilir');
  if (!state.pool.length) throw new Error('Pas için soru kalmadı');
  const used = new Set(state.rounds.map((r) => r.qid));
  const pool = state.pool.slice();
  let qid = pool.shift();
  while (used.has(qid) && pool.length) qid = pool.shift();
  pool.push(state.rounds[state.index].qid);
  return setRound(state, { qid }, { pool, passes: state.passes + 1 });
}

/**
 * Cevaplar açılır.
 * @param {{idx:number, answer:object, confident?:boolean}[]} answers  oyuncu sırasına (idx) göre
 */
export function reveal(state, answers) {
  if (state.phase !== 'answer') throw new Error('Açılış zamanı değil');
  const { round, question } = current(state);
  const byIdx = new Map();
  for (const a of answers || []) {
    if (Number.isInteger(a.idx) && a.idx >= 0 && a.idx < state.players.length && !byIdx.has(a.idx)) byIdx.set(a.idx, a);
  }
  const t = byIdx.get(round.target);
  if (!t || !validAnswer(question, t.answer)) {
    // Sahnedeki cevap vermedi (ayrıldı ya da beklemeden açıldı): soru puansız geçer.
    return setRound(state, { void: true, result: { target: null, guesses: [] } }, { phase: 'reveal' });
  }
  const targetAnswer = question.type === 'f' ? { text: t.answer.text.trim() } : { i: t.answer.i };
  const confidentUsed = state.confidentUsed.slice();
  const guesses = [];
  for (const [idx, a] of [...byIdx.entries()].sort((x, y) => x[0] - y[0])) {
    if (idx === round.target) continue;
    const ok = validAnswer(question, a.answer);
    const answer = ok ? (question.type === 'f' ? { text: a.answer.text.trim() } : { i: a.answer.i }) : null;
    const confident = !!a.confident && ok && !confidentUsed[idx];
    if (confident) confidentUsed[idx] = true;
    let match = false;
    if (answer) {
      if (question.type === 'f') match = normalize(answer.text) === normalize(targetAnswer.text) ? true : null;
      else match = answer.i === targetAnswer.i;
    }
    guesses.push({ idx, answer, confident, match });
  }
  let next = setRound(state, { result: { target: targetAnswer, guesses } }, { phase: 'reveal', confidentUsed });
  if (!needsJudging(next)) next = score(next);
  return next;
}

export function needsJudging(state) {
  const r = state.rounds[state.index];
  return state.phase === 'reveal' && !!r && !r.void && !r.scored && r.result.guesses.some((g) => g.match === null);
}

/** Sahnedeki kişi, yazımı tutmayan serbest tahminlerden sayılanları seçer. */
export function judge(state, countedIdx) {
  if (!needsJudging(state)) throw new Error('Karar verilecek cevap yok');
  const set = new Set(Array.isArray(countedIdx) ? countedIdx : []);
  const r = state.rounds[state.index];
  const guesses = r.result.guesses.map((g) => (g.match === null ? { ...g, match: set.has(g.idx) } : g));
  return score(setRound(state, { result: { ...r.result, guesses } }));
}

function score(state) {
  const r = state.rounds[state.index];
  const points = state.players.map(() => 0);
  if (!r.void) {
    for (const g of r.result.guesses) {
      if (g.match) {
        points[g.idx] += g.confident ? 2 : 1;
        points[r.target] += 1;
      }
    }
  }
  const scores = state.scores.map((s, i) => s + points[i]);
  return setRound(state, { points, scored: true }, { scores });
}

export function next(state) {
  if (state.phase !== 'reveal' || needsJudging(state)) throw new Error('Tur bitmedi');
  let s = state;
  if (!s.rounds[s.index].scored) s = score(s);
  const index = s.index + 1;
  return { ...s, index, phase: index >= s.rounds.length ? 'done' : 'answer' };
}

/**
 * Bir oyuncu ayrıldı: sonraki sorularda sahne sırası kalanlara geçer.
 * O anki soru, sahnedeki ayrıldıysa cevapsız kalıp puansız geçer.
 */
export function removePlayer(state, idx) {
  if (!state.active[idx]) return state;
  const active = state.active.slice();
  active[idx] = false;
  const alive = active.map((a, i) => (a ? i : -1)).filter((i) => i >= 0);
  if (!alive.length) return { ...state, active };
  const rounds = state.rounds.map((r, i) => {
    if (i <= state.index || r.target !== idx) return r;
    // ayrılanın yerine sırayla kalanlardan biri
    const target = alive[i % alive.length];
    return { ...r, target };
  });
  return { ...state, active, rounds };
}

/**
 * Oyun sonu özeti: sıralama, kim kimi ne kadar tanıyor, ödüller.
 * knows[a][b] = { correct, total }: a, b sahnedeyken kaç kez doğru tahmin etti.
 */
export function summarize(state) {
  const n = state.players.length;
  const knows = Array.from({ length: n }, () => Array.from({ length: n }, () => ({ correct: 0, total: 0 })));
  const wrongConfident = state.players.map(() => 0);
  const rows = [];
  state.rounds.forEach((r, i) => {
    if (i >= state.index && state.phase !== 'done') return;
    const q = findQuestion(r.qid);
    const row = { qid: r.qid, type: q.type, text: render(q.text, state.players[r.target]), target: r.target, void: r.void, correct: '', guesses: [] };
    if (!r.void && r.result) {
      row.correct = answerLabel(q, r.result.target);
      for (const g of r.result.guesses) {
        knows[g.idx][r.target].total += 1;
        if (g.match) knows[g.idx][r.target].correct += 1;
        if (g.confident && !g.match) wrongConfident[g.idx] += 1;
        row.guesses.push({ idx: g.idx, guess: answerLabel(q, g.answer), match: !!g.match, confident: g.confident });
      }
    }
    rows.push(row);
  });

  const ratio = (c, t) => (t ? c / t : null);
  const guessStats = state.players.map((_, a) => {
    let c = 0, t = 0;
    for (let b = 0; b < n; b++) if (b !== a) { c += knows[a][b].correct; t += knows[a][b].total; }
    return { idx: a, correct: c, total: t, ratio: ratio(c, t) };
  });
  const knownStats = state.players.map((_, b) => {
    let c = 0, t = 0;
    for (let a = 0; a < n; a++) if (a !== b) { c += knows[a][b].correct; t += knows[a][b].total; }
    return { idx: b, correct: c, total: t, ratio: ratio(c, t) };
  });

  const best = (list, cmp) => list.filter((x) => x.ratio !== null).sort(cmp)[0] || null;
  const detective = best(guessStats, (x, y) => y.ratio - x.ratio || y.correct - x.correct || x.idx - y.idx);
  const openBook = best(knownStats, (x, y) => y.ratio - x.ratio || y.correct - x.correct || x.idx - y.idx);
  const mystery = best(knownStats, (x, y) => x.ratio - y.ratio || y.total - x.total || x.idx - y.idx);

  let pair = null;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    const c = knows[a][b].correct + knows[b][a].correct;
    const t = knows[a][b].total + knows[b][a].total;
    if (!t) continue;
    const r = c / t;
    if (!pair || r > pair.ratio || (r === pair.ratio && c > pair.correct)) pair = { a, b, correct: c, total: t, ratio: r };
  }
  const victimIdx = wrongConfident.reduce((m, v, i) => (v > (m === -1 ? 0 : wrongConfident[m]) ? i : m), -1);

  const ranking = state.players.map((name, idx) => ({ idx, name, score: state.scores[idx], active: state.active[idx] }))
    .sort((x, y) => y.score - x.score || x.idx - y.idx);

  return {
    players: state.players.slice(),
    ranking,
    knows,
    guessStats,
    knownStats,
    awards: {
      detective: detective && detective.ratio > 0 ? detective : null,
      openBook: openBook && openBook.ratio > 0 ? openBook : null,
      mystery: mystery && openBook && mystery.idx !== openBook.idx ? mystery : null,
      pair: pair && pair.ratio > 0 ? pair : null,
      confidentVictim: victimIdx >= 0 ? { idx: victimIdx, count: wrongConfident[victimIdx] } : null,
    },
    rows,
  };
}
