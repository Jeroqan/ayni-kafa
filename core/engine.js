// Aynı Kafa oyun motoru. Saf fonksiyonlar, durum düz JSON (kaydedilebilir).
// Web sürümü ve Expo uygulaması aynı dosyayı kullanır.
//
// Tur akışı (tek telefon):
//   'target'  hedef kişi kendi cevabını verir (pas geçebilir)
//   'guess'   diğer oyuncu tahmin eder ("Eminim" jetonu bir kez)
//   'reveal'  iki cevap aynı anda açılır; serbest cevapta eşleşme belli değilse
//             oyuncular judge() ile karar verir
//   sonra next() -> bir sonraki tur ya da 'done'

import { DECKS, findQuestion } from './decks.js';

export const GAME_LENGTH = 10;
export const REPEAT_SLOT = 2; // defterden gelen tekrar sorusu 3. soruda

export const TITLES = [
  { min: 10, name: 'Aynı Kafa', line: 'Birbirinizin aklını okuyorsunuz.' },
  { min: 8, name: 'Tek Yürek', line: 'Neredeyse kusursuz. Kalan iki soru sohbet konusu.' },
  { min: 6, name: 'Yolunda Gidiyor', line: 'İyi tanışıyorsunuz, defterde de yeni şeyler var.' },
  { min: 4, name: 'Daha Çok Sohbet', line: 'Defter doldu; bu akşam konuşacak çok şey var.' },
  { min: 2, name: 'Tanışma Aşaması', line: 'Her şeyin bir başlangıcı var.' },
  { min: 0, name: 'Yeniden Tanışalım', line: 'Kahveler benden, baştan anlatın.' },
];

export function titleFor(score) {
  const s = Math.min(score, GAME_LENGTH);
  return TITLES.find((t) => s >= t.min);
}

// Tohumlu rastgele sayı üreteci (test edilebilir karıştırma için)
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function render(text, name) {
  return text.replace(/\{ad\}/g, name);
}

// Serbest cevap karşılaştırması: büyük-küçük harf, noktalama ve
// Türkçe karakter farkını yok sayar ("Çay." == "cay").
export function normalize(s) {
  return String(s || '')
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c])
    .replace(/[âîû]/g, (c) => ({ â: 'a', î: 'i', û: 'u' })[c])
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function coupleKey(names) {
  return names.map((n) => normalize(n)).sort().join('|');
}

export function answerLabel(question, answer) {
  if (!answer) return '';
  if (question.type === 'f') return answer.text;
  return question.options[answer.i];
}

function autoMatch(question, a, b) {
  if (question.type === 'f') return normalize(a.text) === normalize(b.text) ? true : null;
  return a.i === b.i;
}

/**
 * Yeni oyun.
 * @param {object} o
 * @param {string[]} o.players  iki oyuncunun adı
 * @param {string[]} o.deckIds  seçilen desteler (açık olanlar)
 * @param {number}   o.seed
 * @param {object[]} [o.notebook]  bu çiftin defter kayıtları (tekrar sorusu için)
 */
export function createGame({ players, deckIds, seed = Date.now(), notebook = [] }) {
  if (!players || players.length !== 2) throw new Error('İki oyuncu gerekli');
  const names = players.map((p) => String(p).trim());
  if (names.some((n) => !n)) throw new Error('Oyuncu adları boş olamaz');
  if (normalize(names[0]) === normalize(names[1])) throw new Error('İki oyuncunun adı farklı olmalı');
  const rand = rng(seed);
  const pool = shuffle(deckIds.flatMap((d) => DECKS[d]?.questions.map((q) => q.id) || []), rand);
  if (pool.length < GAME_LENGTH) throw new Error('Destede yeterli soru yok');

  const rounds = [];
  for (let i = 0; i < GAME_LENGTH; i++) {
    rounds.push({ qid: pool.shift(), target: i % 2, repeat: null, targetAnswer: null, guess: null, confident: false, match: null, points: 0 });
  }

  // Defterden bir tekrar sorusu: öğrenilmemiş, hedefi bu oyunda olan bir kayıt
  const open = notebook.filter((e) => !e.learned && findQuestion(e.qid));
  if (open.length) {
    const entry = open[Math.floor(rand() * open.length)];
    const target = names.findIndex((n) => normalize(n) === normalize(entry.targetName));
    if (target !== -1) {
      let slot = REPEAT_SLOT;
      if (rounds[slot].target !== target) slot += 1;
      pool.push(rounds[slot].qid);
      rounds[slot] = { ...rounds[slot], qid: entry.qid, target, repeat: { entryId: entry.id, correct: entry.correct, guess: entry.guess } };
      // aynı soru başka turda da çıkmışsa onu değiştir
      rounds.forEach((r, i) => {
        if (i !== slot && r.qid === entry.qid) r.qid = pool.shift();
      });
    }
  }

  return { v: 1, seed, players: names, deckIds, rounds, pool, index: 0, phase: 'target', confidentUsed: false, score: 0, passes: 0 };
}

export function current(state) {
  const round = state.rounds[state.index];
  if (!round) return null;
  const question = findQuestion(round.qid);
  const targetName = state.players[round.target];
  const guesserName = state.players[1 - round.target];
  return { round, question, targetName, guesserName, text: render(question.text, targetName), number: state.index + 1, total: state.rounds.length };
}

function setRound(state, patch, extra = {}) {
  const rounds = state.rounds.slice();
  rounds[state.index] = { ...rounds[state.index], ...patch };
  return { ...state, rounds, ...extra };
}

function validAnswer(question, answer) {
  if (!answer) return false;
  if (question.type === 'f') return typeof answer.text === 'string' && answer.text.trim().length > 0;
  return Number.isInteger(answer.i) && answer.i >= 0 && answer.i < question.options.length;
}

/** Pas: soru yenisiyle değişir, puan etkilenmez. Yalnız hedef cevaplamadan önce. */
export function pass(state) {
  if (state.phase !== 'target') throw new Error('Pas yalnız soru başında geçilebilir');
  if (!state.pool.length) throw new Error('Pas için soru kalmadı');
  const used = new Set(state.rounds.map((r) => r.qid));
  const pool = state.pool.slice();
  let qid = pool.shift();
  while (used.has(qid) && pool.length) qid = pool.shift();
  pool.push(state.rounds[state.index].qid);
  return setRound(state, { qid, repeat: null }, { pool, passes: state.passes + 1 });
}

export function answerTarget(state, answer) {
  if (state.phase !== 'target') throw new Error('Sıra hedef kişide değil');
  const { question } = current(state);
  if (!validAnswer(question, answer)) throw new Error('Geçersiz cevap');
  const clean = question.type === 'f' ? { text: answer.text.trim() } : { i: answer.i };
  return setRound(state, { targetAnswer: clean }, { phase: 'guess' });
}

export function answerGuess(state, answer, confident = false) {
  if (state.phase !== 'guess') throw new Error('Sıra tahminde değil');
  const { question, round } = current(state);
  if (!validAnswer(question, answer)) throw new Error('Geçersiz cevap');
  if (confident && state.confidentUsed) throw new Error('Eminim jetonu bu oyunda kullanıldı');
  const clean = question.type === 'f' ? { text: answer.text.trim() } : { i: answer.i };
  const match = autoMatch(question, round.targetAnswer, clean);
  let next = setRound(state, { guess: clean, confident: !!confident, match }, { phase: 'reveal', confidentUsed: state.confidentUsed || !!confident });
  if (match !== null) next = score(next);
  return next;
}

function score(state) {
  const r = state.rounds[state.index];
  const points = r.match ? (r.confident ? 2 : 1) : 0;
  return setRound(state, { points }, { score: state.score + points });
}

/** Serbest cevapta oyuncular karar verir: "Bu sayılır" (true) ya da değil. */
export function judge(state, counted) {
  const r = state.rounds[state.index];
  if (state.phase !== 'reveal' || r.match !== null) throw new Error('Karar verilecek cevap yok');
  return score(setRound(state, { match: !!counted }));
}

export function needsJudging(state) {
  const r = state.rounds[state.index];
  return state.phase === 'reveal' && r && r.match === null;
}

export function next(state) {
  if (state.phase !== 'reveal' || needsJudging(state)) throw new Error('Tur bitmedi');
  const index = state.index + 1;
  return { ...state, index, phase: index >= state.rounds.length ? 'done' : 'target' };
}

export function summarize(state) {
  const rows = state.rounds.map((r) => {
    const q = findQuestion(r.qid);
    return {
      qid: r.qid,
      type: q.type,
      text: render(q.text, state.players[r.target]),
      target: r.target,
      targetName: state.players[r.target],
      guesserName: state.players[1 - r.target],
      correct: answerLabel(q, r.targetAnswer),
      guess: answerLabel(q, r.guess),
      match: !!r.match,
      confident: r.confident,
      repeat: !!r.repeat,
      points: r.points,
    };
  });
  const matches = rows.filter((r) => r.match).length;
  // Paylaşım kartı için "en komik eşleşmeme": serbest cevaplı ya da en uzun fark
  const misses = rows.filter((r) => !r.match);
  const highlight = misses.slice().sort((a, b) => (b.correct.length + b.guess.length) - (a.correct.length + a.guess.length))[0] || null;
  return { score: state.score, matches, total: rows.length, title: titleFor(state.score), rows, misses, highlight };
}

/**
 * Oyun bitince defteri günceller. Eşleşmeyen her cevap deftere yazılır;
 * tekrar sorusu bu sefer eşleştiyse kayıt "öğrenildi" olur.
 * @returns yeni defter listesi (en yeni başta)
 */
export function updateNotebook(notebook, state, now = new Date().toISOString()) {
  let list = notebook.slice();
  state.rounds.forEach((r, i) => {
    const q = findQuestion(r.qid);
    if (r.repeat) {
      list = list.map((e) => (e.id === r.repeat.entryId
        ? (r.match ? { ...e, learned: true, learnedAt: now } : { ...e, correct: answerLabel(q, r.targetAnswer), guess: answerLabel(q, r.guess), date: now })
        : e));
      return;
    }
    if (r.match) return;
    list.unshift({
      id: `${state.seed}-${i}`,
      qid: r.qid,
      text: render(q.text, state.players[r.target]),
      targetName: state.players[r.target],
      guesserName: state.players[1 - r.target],
      correct: answerLabel(q, r.targetAnswer),
      guess: answerLabel(q, r.guess),
      date: now,
      learned: false,
    });
  });
  return list;
}

/** Bir çiftin kalıcı kaydı (cihazda tutulur). */
export function emptyCouple(players) {
  return { names: players.slice(), games: 0, best: 0, lastPlayed: null, notebook: [] };
}

export function recordGame(couple, state, now = new Date().toISOString()) {
  return {
    ...couple,
    names: state.players.slice(),
    games: couple.games + 1,
    best: Math.max(couple.best, state.score),
    lastPlayed: now,
    notebook: updateNotebook(couple.notebook, state, now),
  };
}

// Türkçe ekler: isimlere kesme işaretiyle yönelme (-e/-a) ve iyelik (-in/-ın/-un/-ün).
// Son ünlüye göre ses uyumu; ünlüyle bitenlerde kaynaştırma harfi.
const BACK = 'aıou', FRONT = 'eiöü', VOWELS = BACK + FRONT;
function lastVowel(name) {
  const s = String(name).toLocaleLowerCase('tr');
  for (let i = s.length - 1; i >= 0; i--) if (VOWELS.includes(s[i])) return s[i];
  return 'e';
}
function endsWithVowel(name) {
  return VOWELS.includes(String(name).toLocaleLowerCase('tr').slice(-1));
}
/** "Selin" -> "Selin'e", "Ali" -> "Ali'ye", "Can" -> "Can'a" */
export function dative(name) {
  const v = BACK.includes(lastVowel(name)) ? 'a' : 'e';
  return `${name}'${endsWithVowel(name) ? 'y' : ''}${v}`;
}
/** "Selin" -> "Selin'in", "Ayşe" -> "Ayşe'nin", "Umut" -> "Umut'un", "Gül" -> "Gül'ün" */
export function genitive(name) {
  const lv = lastVowel(name);
  const v = { a: 'ı', ı: 'ı', o: 'u', u: 'u', e: 'i', i: 'i', ö: 'ü', ü: 'ü' }[lv];
  return `${name}'${endsWithVowel(name) ? 'n' : ''}${v}n`;
}
