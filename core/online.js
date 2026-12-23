// Oda modu: sunucudan gelen sıra numaralı hamleleri oyun motorlarına çevirir.
// Saf fonksiyonlar. Ağ katmanı (Supabase) bu dosyada yok; web ve uygulama kendi
// bağlantı kodundan gelen hamleleri applyEvents() ile buraya verir.
//
// Odadaki her telefon aynı başlangıçtan (tohum, oyuncular, desteler) ve aynı hamle
// listesinden aynı oyunu hesaplar. 2 kişide çift motoru (engine.js), 3 ve üstünde
// grup motoru (group.js) kullanılır.
//
// Hamle türleri (supabase/01_odalar.sql ile aynı):
//   joined left kicked owner start answered reveal pass judge ready next closed

import * as E from './engine.js';
import * as G from './group.js';

export const ROOM_VERSION = 1;

/** Odaya girmeden önceki boş durum. */
export function createRoomState({ mySlot = null } = {}) {
  return {
    seq: 0,
    mySlot,
    status: 'lobby', // lobby playing done closed
    phase: 'lobby', // lobby answer reveal done
    players: {}, // slot -> { slot, name, avatar, active }
    ownerSlot: 0,
    mode: null, // 'cift' | 'grup'
    order: [], // oyundaki slotlar, motor sırasına göre
    game: null,
    round: 0,
    roundTotal: null,
    answered: [], // bu turda cevap veren slotlar
    ready: [], // çiftte "Devam"a basanlar
    lastReveal: null,
    closedReason: null,
    needsSync: false,
    error: null,
  };
}

/** Oyuncunun motor sırasındaki yeri. */
export function idxOf(state, slot) {
  return state.order.indexOf(slot);
}
export function slotOf(state, idx) {
  return state.order[idx];
}

/** Oda sahibinin start_game'e vereceği soru sayısı. */
export function roundTotalFor(playerCount) {
  return playerCount === 2 ? E.GAME_LENGTH : G.groupLength(playerCount);
}

/** Çift odasında tekrar sorusu: oda sahibinin defterinden açık bir kayıt (yalnız gereken alanlar). */
export function pickRepeat(notebook, names, seed = Date.now()) {
  const open = (notebook || []).filter((e) => !e.learned && names.some((n) => E.normalize(n) === E.normalize(e.targetName)));
  if (!open.length) return null;
  const e = open[Math.floor(E.rng(seed)() * open.length)];
  return { id: e.id, qid: e.qid, targetName: e.targetName, correct: e.correct, guess: e.guess };
}

/**
 * Hamleleri uygular. Sırası bozuk ya da tekrar gelen hamleler düzeltilir:
 * zaten uygulananlar atlanır, araya boşluk girerse needsSync olur (get_room ile tamamlanmalı).
 */
export function applyEvents(state, events) {
  let s = state;
  const list = (events || []).slice().sort((a, b) => a.seq - b.seq);
  for (const ev of list) {
    if (ev.seq <= s.seq) continue;
    if (ev.seq !== s.seq + 1) return { ...s, needsSync: true };
    s = { ...applyEvent(s, ev), seq: ev.seq, needsSync: false };
  }
  return s;
}

function names(state) {
  return state.order.map((slot) => state.players[slot]?.name || '?');
}

// Motorun beklediği cevap biçimine zorlar; geçersizse eşleşmeyecek bir cevap üretir.
function coerce(question, answer, avoid) {
  if (question.type === 'f') {
    return answer && typeof answer.text === 'string' && answer.text.trim() ? { text: answer.text.trim() } : { text: '—' };
  }
  if (answer && Number.isInteger(answer.i) && answer.i >= 0 && answer.i < question.options.length) return { i: answer.i };
  const alt = avoid && Number.isInteger(avoid.i) ? (avoid.i + 1) % question.options.length : 0;
  return { i: alt };
}

function applyEvent(state, ev) {
  const p = ev.payload || {};
  switch (ev.kind) {
    case 'joined': {
      const players = { ...state.players, [ev.slot]: { slot: ev.slot, name: p.name, avatar: p.avatar ?? 0, active: true } };
      return { ...state, players };
    }
    case 'left':
    case 'kicked': {
      const old = state.players[ev.slot];
      const players = { ...state.players, [ev.slot]: { ...(old || { slot: ev.slot, name: '?', avatar: 0 }), active: false, kicked: ev.kind === 'kicked' } };
      let game = state.game;
      const idx = idxOf(state, ev.slot);
      if (game && state.mode === 'grup' && idx >= 0) game = G.removePlayer(game, idx);
      return { ...state, players, game, answered: state.answered.filter((x) => x !== ev.slot), ready: state.ready.filter((x) => x !== ev.slot) };
    }
    case 'owner':
      return { ...state, ownerSlot: ev.slot };
    case 'start': {
      const roster = (p.players || []).slice().sort((a, b) => a.slot - b.slot);
      const players = { ...state.players };
      for (const r of roster) players[r.slot] = { ...(players[r.slot] || {}), slot: r.slot, name: r.name, avatar: r.avatar ?? 0, active: true };
      const order = roster.map((r) => r.slot);
      const nm = roster.map((r) => r.name);
      const deckIds = p.deck_ids || ['temel'];
      let game;
      try {
        if (p.mode === 'cift') {
          const notebook = p.repeat ? [{ ...p.repeat, learned: false }] : [];
          game = E.createGame({ players: nm, deckIds, seed: Number(p.seed) >>> 0, notebook });
        } else {
          game = G.createGroupGame({ players: nm, deckIds, seed: Number(p.seed) >>> 0 });
        }
      } catch (err) {
        return { ...state, players, order, status: 'playing', mode: p.mode, error: err.message };
      }
      return {
        ...state, players, order, mode: p.mode, game, status: 'playing', phase: 'answer',
        round: 0, roundTotal: p.round_total ?? game.rounds.length, answered: [], ready: [], lastReveal: null,
      };
    }
    case 'answered':
      return state.answered.includes(ev.slot) ? state : { ...state, answered: [...state.answered, ev.slot] };
    case 'pass': {
      if (!state.game) return state;
      try {
        const game = state.mode === 'cift' ? E.pass(state.game) : G.pass(state.game);
        return { ...state, game };
      } catch (err) {
        return { ...state, error: err.message };
      }
    }
    case 'reveal': {
      if (!state.game) return state;
      const answers = (p.answers || []).map((a) => ({ ...a, idx: idxOf(state, a.slot) })).filter((a) => a.idx >= 0);
      let game = state.game;
      try {
        if (state.mode === 'cift') {
          const c = E.current(game);
          const t = answers.find((a) => a.idx === c.round.target);
          const g = answers.find((a) => a.idx === 1 - c.round.target);
          const ta = coerce(c.question, t?.answer, null);
          game = E.answerTarget(game, ta);
          const ga = coerce(c.question, g?.answer, ta);
          game = E.answerGuess(game, ga, !!g?.confident && !game.confidentUsed);
        } else {
          game = G.reveal(game, answers.map((a) => ({ idx: a.idx, answer: a.answer, confident: a.confident })));
        }
      } catch (err) {
        return { ...state, error: err.message };
      }
      return { ...state, game, phase: 'reveal', answered: [], lastReveal: { round: ev.round, answers: p.answers || [] } };
    }
    case 'judge': {
      if (!state.game) return state;
      try {
        let game;
        if (state.mode === 'cift') {
          game = E.needsJudging(state.game) ? E.judge(state.game, !!p.counted) : state.game;
        } else {
          const counted = Array.isArray(p.counted) ? p.counted.map((slot) => idxOf(state, slot)).filter((i) => i >= 0) : [];
          game = G.needsJudging(state.game) ? G.judge(state.game, counted) : state.game;
        }
        return { ...state, game };
      } catch (err) {
        return { ...state, error: err.message };
      }
    }
    case 'ready':
      return state.ready.includes(ev.slot) ? state : { ...state, ready: [...state.ready, ev.slot] };
    case 'next': {
      if (!state.game) return state;
      let game = state.game;
      try {
        if (state.mode === 'cift') {
          // Karar verilmeden ilerlendiyse (eski istemci), eşleşmedi say.
          if (E.needsJudging(game)) game = E.judge(game, false);
          game = E.next(game);
        } else {
          if (G.needsJudging(game)) game = G.judge(game, []);
          game = G.next(game);
        }
      } catch (err) {
        return { ...state, error: err.message };
      }
      const done = !!p.done || game.phase === 'done';
      return { ...state, game, round: ev.round ?? state.round + 1, phase: done ? 'done' : 'answer', status: done ? 'done' : state.status, answered: [], ready: [] };
    }
    case 'closed':
      return { ...state, status: state.status === 'done' ? 'done' : 'closed', closedReason: p.reason || null };
    default:
      return state;
  }
}

/**
 * Bu telefonun şu anki görevi (ekranın ne göstereceği).
 * @returns {{ step: string, role?: string, question?: object, text?: string, targetSlot?: number }}
 */
export function myTurn(state) {
  if (state.status === 'closed') return { step: 'closed' };
  if (state.status === 'lobby') return { step: 'lobby' };
  if (!state.game || state.error) return { step: 'error' };
  if (state.phase === 'done' || state.status === 'done') return { step: 'result' };
  const me = idxOf(state, state.mySlot);
  if (me < 0 || !state.players[state.mySlot]?.active) return { step: 'spectator' };
  const c = state.mode === 'cift' ? E.current(state.game) : G.current(state.game);
  const targetIdx = c.round.target;
  const role = me === targetIdx ? 'target' : 'guesser';
  const base = { question: c.question, text: c.text, number: c.number, total: c.total, targetSlot: slotOf(state, targetIdx), targetName: c.targetName, role };
  if (state.phase === 'answer') {
    return { ...base, step: state.answered.includes(state.mySlot) ? 'waiting' : 'answer' };
  }
  if (state.phase === 'reveal') {
    const needs = state.mode === 'cift' ? E.needsJudging(state.game) : G.needsJudging(state.game);
    if (needs) return { ...base, step: role === 'target' ? 'judge' : 'judging' };
    return { ...base, step: 'reveal', iAmReady: state.ready.includes(state.mySlot) };
  }
  return { step: 'error' };
}

/** Bu telefon Eminim jetonunu kullanabilir mi? */
export function canUseConfident(state) {
  if (!state.game) return false;
  if (state.mode === 'cift') return !state.game.confidentUsed;
  const me = idxOf(state, state.mySlot);
  return me >= 0 && !state.game.confidentUsed[me];
}

export function activeSlots(state) {
  return Object.values(state.players).filter((p) => p.active).map((p) => p.slot).sort((a, b) => a - b);
}
