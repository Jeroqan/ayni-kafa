// Oda modu ekranları (2-8 telefon). app.js bu dosyayı ortak yardımcılarıyla kurar.
// Kurallar core/online.js, core/group.js ve core/comments.js'de; bağlantı net.js'de.

import * as E from './core/engine.js';
import * as G from './core/group.js';
import * as O from './core/online.js';
import * as C from './core/comments.js';
import { DECKS, DECK_INFO } from './core/decks.js';
import { getNet, errorText } from './net.js';

const ROOM_KEY = 'aynikafa.room';

export function createRoomMode(h) {
  // h: { esc, av, I, toast, beep, buzz, confetti, draw, getStore, saveStore, unlocked, avIndex, openAvatars, goHome }
  const { esc, av, I } = h;
  let R = null; // açık oda oturumu
  let form = { name: '', avatar: 0, code: '', busy: false };

  // ---------- oturum ----------
  function saved() { try { return JSON.parse(localStorage.getItem(ROOM_KEY) || 'null'); } catch (e) { return null; } }
  function save(v) { try { v ? localStorage.setItem(ROOM_KEY, JSON.stringify(v)) : localStorage.removeItem(ROOM_KEY); } catch (e) { /* yok */ } }

  function openMenu(code = '') {
    const store = h.getStore();
    const name = form.name || store.lastNames?.[0] || '';
    form = { ...form, name, avatar: h.avIndex(name, 0), code: code || form.code, busy: false };
    const prev = saved();
    if (prev && !R) {
      // yarım kalan odaya dönmeyi dene
      resume(prev);
    }
    return 'room-menu';
  }

  async function resume(prev) {
    try {
      const net = await getNet();
      const data = await net.rpc('get_room', { p_room: prev.roomId, p_after_seq: 0 });
      if (data.room.status === 'lobby' || data.room.status === 'playing') {
        await enter(net, prev.roomId, data.me.slot, data.room.code, data);
        h.toast('Yarım kalan odaya döndün.');
      } else save(null);
    } catch (e) { save(null); }
  }

  async function withNet(fn) {
    if (form.busy) return;
    form.busy = true; h.draw();
    try {
      const net = await getNet();
      await fn(net);
    } catch (e) {
      h.toast(errorText(e));
    } finally {
      form.busy = false; h.draw();
    }
  }

  function cleanName() {
    const n = form.name.trim().replace(/\s+/g, ' ');
    if (!n || n.length > 20) { h.toast('Adını yaz (en çok 20 karakter).'); return null; }
    return n;
  }

  function rememberMe(name) {
    const store = h.getStore();
    store.lastNames = [name, store.lastNames?.[1] || ''];
    store.avatars = { ...(store.avatars || {}), [E.normalize(name)]: form.avatar };
    h.saveStore();
  }

  function createRoom() {
    const name = cleanName(); if (!name) return;
    withNet(async (net) => {
      rememberMe(name);
      const r = await net.rpc('create_room', { p_name: name, p_avatar: form.avatar, p_version: O.ROOM_VERSION, p_deck_ids: ['temel'], p_max_players: G.MAX_PLAYERS });
      await enter(net, r.room_id, r.slot, r.code);
    });
  }

  function joinRoom() {
    const name = cleanName(); if (!name) return;
    const code = form.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 5) { h.toast('Kod 5 karakter.'); return; }
    withNet(async (net) => {
      rememberMe(name);
      const r = await net.rpc('join_room', { p_code: code, p_name: name, p_avatar: form.avatar, p_version: O.ROOM_VERSION });
      if (r.error) throw new Error(r.error);
      await enter(net, r.room_id, r.slot, code);
    });
  }

  async function enter(net, roomId, slot, code, first = null) {
    leaveLocal();
    R = {
      net, roomId, code, rs: O.createRoomState({ mySlot: slot }), online: [], live: false,
      unsub: null, poll: null, busy: false, sure: false, flipRound: null, flipped: true,
      judgeSel: [], recorded: false, deckIds: ['temel'], answerSince: Date.now(), lastPhaseKey: '', ownerSlot: 0,
      draft: '', lastSig: '',
    };
    save({ roomId, code, slot });
    if (first) apply(first); else await sync();
    R.unsub = net.subscribe(roomId, {
      meta: { slot },
      onEvent: (ev) => { if (!R) return; R.rs = O.applyEvents(R.rs, [ev]); if (R.rs.needsSync) sync(); else changed(); },
      onPresence: (slots) => { if (!R) return; const same = slots.join() === R.online.join(); R.online = slots; if (!same) redraw(); },
      onStatus: (st) => { if (!R) return; const live = st === 'SUBSCRIBED'; if (live !== R.live) { R.live = live; restartPoll(); } if (live) sync(); },
    });
    restartPoll();
    changed();
  }

  function restartPoll() {
    if (!R) return;
    clearInterval(R.poll);
    R.poll = setInterval(() => sync(), R.live ? 8000 : 2500);
  }

  function apply(data) {
    if (!R) return;
    R.ownerSlot = data.room.owner_slot ?? R.ownerSlot;
    R.rs = O.applyEvents(R.rs, data.events);
    if (R.rs.needsSync) R.rs = O.applyEvents(O.createRoomState({ mySlot: R.rs.mySlot }), data.events);
    R.myAnswer = data.my_answer;
  }

  let syncing = false;
  async function sync(full = false) {
    if (!R || syncing) return;
    syncing = true;
    try {
      const after = full || R.rs.needsSync ? 0 : R.rs.seq;
      const data = await R.net.rpc('get_room', { p_room: R.roomId, p_after_seq: after });
      if (!R) return;
      if (after === 0) R.rs = O.createRoomState({ mySlot: data.me.slot });
      apply(data);
      changed();
    } catch (e) {
      if (String(e.message) === 'odada_degilsin') { closeUI('Artık bu odada değilsin.'); }
    } finally { syncing = false; }
  }

  function changed() {
    if (!R) return;
    const rs = R.rs;
    if (rs.status === 'closed') {
      const why = rs.closedReason === 'sure_doldu' ? 'Oda uzun süre boş kaldığı için kapandı.' : 'Oyuncular ayrıldığı için oda kapandı.';
      closeUI(why);
      return;
    }
    if (rs.error) { h.toast('Oyun eşitlenemedi: ' + rs.error); }
    const key = `${rs.status}:${rs.round}:${rs.phase}`;
    if (key !== R.lastPhaseKey) {
      R.lastPhaseKey = key;
      if (rs.phase === 'answer') { R.answerSince = Date.now(); R.sure = false; R.judgeSel = []; R.draft = ''; }
      if (rs.phase === 'reveal' && R.flipRound !== rs.round) {
        R.flipRound = rs.round; R.flipped = false;
        h.beep('flip');
        requestAnimationFrame(() => requestAnimationFrame(() => {
          if (!R) return;
          R.flipped = true;
          document.querySelectorAll('.flip').forEach((f) => f.classList.add('on'));
          setTimeout(() => { h.draw(); feedback(); }, 650);
        }));
      }
      if ((rs.status === 'done' || rs.phase === 'done') && !R.recorded) record();
    }
    redraw();
  }

  // Yalnız ekranda görünen bir şey değiştiyse yeniden çiz: yoklama ve canlı yayın her birkaç saniyede bir
  // gelir; her seferinde çizmek, yazı yazılırken klavyeyi ve imleci bozar.
  function redraw() {
    if (!R) return;
    const rs = R.rs;
    const amOwner = rs.mySlot === (rs.ownerSlot ?? R.ownerSlot);
    const forceReady = rs.mode === 'grup' && amOwner && rs.phase === 'answer' && Date.now() - R.answerSince > 60000;
    const sig = [screenFor(), rs.seq, R.online.join(), R.live, R.busy, R.flipped, forceReady, rs.ownerSlot].join('|');
    if (sig === R.lastSig && h.currentScreen() === screenFor()) return;
    R.lastSig = sig;
    h.setScreen(screenFor());
  }

  function screenFor() {
    if (!R) return 'room-menu';
    if (R.rs.status === 'lobby') return 'room-lobby';
    if (R.rs.status === 'done' || R.rs.phase === 'done') return 'room-result';
    return 'room-play';
  }

  function feedback() {
    const st = myResult();
    if (st === true) { h.beep('ok'); h.buzz([30, 40, 60]); h.confetti(); }
    else if (st === false) { h.beep('no'); h.buzz(120); }
  }

  // Bu turda benim için sonuç: true eşleşti, false eşleşmedi, null belirsiz
  function myResult() {
    const rs = R.rs, g = rs.game;
    if (!g) return null;
    if (rs.mode === 'cift') { const r = g.rounds[g.index]; return r?.match ?? null; }
    const r = g.rounds[g.index], me = O.idxOf(rs, rs.mySlot);
    if (!r?.result || r.void) return null;
    if (r.target === me) return r.result.guesses.some((x) => x.match) ? true : r.result.guesses.every((x) => x.match === false) ? false : null;
    const mine = r.result.guesses.find((x) => x.idx === me);
    return mine ? mine.match : null;
  }

  function record() {
    R.recorded = true;
    save(null);
    const rs = R.rs;
    if (rs.mode !== 'cift' || !rs.game) return;
    const store = h.getStore();
    const key = E.coupleKey(rs.game.players);
    store.couples[key] = E.recordGame(store.couples[key] || E.emptyCouple(rs.game.players), rs.game);
    h.saveStore();
  }

  function leaveLocal() {
    if (!R) return;
    clearInterval(R.poll);
    try { R.unsub?.(); } catch (e) { /* yok */ }
    R = null;
  }

  function closeUI(msg) {
    leaveLocal();
    save(null);
    if (msg) h.toast(msg);
    h.setScreen('room-menu');
  }

  async function leave() {
    if (!R) return h.goHome();
    const { net, roomId } = R;
    const done = R.rs.status === 'done';
    leaveLocal(); save(null);
    if (!done) { try { await net.rpc('leave_room', { p_room: roomId }); } catch (e) { /* zaten çıkmış */ } }
    h.goHome();
  }

  async function send(fn, args, okMsg) {
    if (!R || R.busy) return;
    R.busy = true; h.draw();
    try {
      await R.net.rpc(fn, { p_room: R.roomId, ...args });
      if (okMsg) h.toast(okMsg);
    } catch (e) {
      h.toast(errorText(e));
    } finally {
      if (R) { R.busy = false; await sync(); h.draw(); }
    }
  }

  function startGame() {
    const rs = R.rs;
    const n = O.activeSlots(rs).length;
    if (n < 2) { h.toast('Başlamak için en az 2 kişi gerekiyor.'); return; }
    let decks = R.deckIds.filter((d) => h.unlocked(d));
    if (n > 2) decks = decks.filter((d) => G.GROUP_DECKS.includes(d));
    if (!decks.length) decks = ['temel'];
    let repeat = null;
    if (n === 2) {
      const names = O.activeSlots(rs).map((s) => rs.players[s].name);
      const couple = h.getStore().couples[E.coupleKey(names)];
      repeat = couple ? O.pickRepeat(couple.notebook, names) : null;
      if (E.normalize(names[0]) === E.normalize(names[1])) { h.toast('İki oyuncunun adı farklı olmalı.'); return; }
    }
    send('start_game', { p_round_total: O.roundTotalFor(n), p_deck_ids: decks, p_repeat: repeat });
  }

  function shareLink() {
    const url = new URL(location.href);
    url.search = '?oda=' + R.code;
    url.hash = '';
    return url.toString();
  }
  async function share() {
    const link = shareLink();
    const text = `Aynı Kafa'da odama gel. Kod: ${R.code}`;
    try {
      if (navigator.share) { await navigator.share({ title: 'Aynı Kafa', text, url: link }); return; }
    } catch (e) { if (e?.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(`${text}\n${link}`); h.toast('Bağlantı kopyalandı.'); }
    catch (e) { h.toast('Kod: ' + R.code); }
  }

  // ---------- görünümler ----------
  const top = (title, act = 'home', icon = I.back) =>
    `<div class="top"><button class="icon" data-act="${act}" aria-label="Geri">${icon}</button><span class="hand" style="font-size:calc(28px*var(--hs))">${title}</span><span style="width:44px"></span></div>`;

  function viewMenu() {
    const avBtn = `<button class="avbtn" data-act="r-av" aria-label="Avatarını değiştir">${av(form.avatar, 64)}<span>Avatarı değiştir</span></button>`;
    return `${top('Odada oyna')}
      <p class="muted">Herkes kendi telefonundan oynar. 2 kişide çift oyunu, 3 ile 8 kişide grup oyunu başlar.</p>
      <div class="stack" style="margin-top:8px">
        <div><label class="f" for="rname">Adın</label>
          <input type="text" id="rname" maxlength="20" autocomplete="off" placeholder="Adın" value="${esc(form.name)}">
          ${avBtn}</div>
        <button class="btn pri" data-act="r-create" ${form.busy ? 'disabled' : ''}>Oda aç</button>
        <div class="note">Odaya katılacaksan, açan kişinin kodunu yaz.</div>
        <div><label class="f" for="rcode">Oda kodu</label>
          <input type="text" id="rcode" maxlength="5" autocomplete="off" autocapitalize="characters" placeholder="Örn. K7M4Q" value="${esc(form.code)}" style="text-transform:uppercase;letter-spacing:.2em;font-weight:800"></div>
        <button class="btn sec" data-act="r-join" ${form.busy ? 'disabled' : ''}>Odaya katıl</button>
        <p class="small muted">Oda modu internet ister. Adın ve cevapların yalnız oyun boyunca sunucuda tutulur, oda kapandıktan sonra en geç 24 saat içinde silinir.</p>
      </div>`;
  }

  function playerRow(p, { kick = false } = {}) {
    const rs = R.rs;
    const online = R.live ? R.online.includes(p.slot) : true;
    const owner = p.slot === (rs.ownerSlot ?? R.ownerSlot);
    const me = p.slot === rs.mySlot;
    return `<div class="entry" style="display:flex;align-items:center;gap:10px;padding:10px 12px">
      ${av(p.avatar, 40)}
      <span style="flex:1"><b>${esc(p.name)}</b>${me ? ' <span class="small muted">(sen)</span>' : ''}${owner ? ' <span class="badge">Oda sahibi</span>' : ''}
        ${R.live ? `<br><span class="small" style="color:${online ? 'var(--ok)' : 'var(--soft)'}">${online ? 'Bağlı' : 'Bağlantı yok'}</span>` : ''}</span>
      ${kick && !me ? `<button class="icon" data-act="r-kick" data-slot="${p.slot}" aria-label="${esc(p.name)} odadan çıkar">${I.close}</button>` : ''}
    </div>`;
  }

  function viewLobby() {
    const rs = R.rs;
    const amOwner = rs.mySlot === (rs.ownerSlot ?? R.ownerSlot);
    const players = O.activeSlots(rs).map((s) => rs.players[s]);
    const n = players.length;
    const deckList = DECK_INFO.filter((d) => (n > 2 ? G.GROUP_DECKS.includes(d.id) : true)).map((d) => {
      const on = R.deckIds.includes(d.id), open = h.unlocked(d.id);
      return `<button class="deck" data-act="r-deck" data-id="${d.id}" aria-pressed="${on}" ${open ? '' : 'disabled'}>
        <span class="dot" style="background:${d.color}"></span><span><b>${esc(d.name)}</b><span>${DECKS[d.id].questions.length} soru${open ? '' : ' · kilitli'}</span></span></button>`;
    }).join('');
    const mode = n <= 1 ? 'Diğer oyuncular bekleniyor' : n === 2 ? `Çift oyunu · ${E.GAME_LENGTH} soru` : `Grup oyunu · ${G.groupLength(n)} soru`;
    return `<div class="top"><button class="icon" data-act="r-leave" aria-label="Odadan çık">${I.close}</button><span class="hand" style="font-size:calc(28px*var(--hs))">Oda</span><span style="width:44px"></span></div>
      <div style="text-align:center">
        <p class="muted" style="font-weight:800;margin:0">Oda kodu</p>
        <p class="hand" style="font-size:calc(64px*var(--hs));letter-spacing:.12em;margin:0" aria-label="Oda kodu ${esc(R.code.split('').join(' '))}">${esc(R.code)}</p>
        <button class="btn sec" data-act="r-share" style="margin-top:6px">Kodu paylaş</button>
      </div>
      <h2 style="margin-top:18px;font-size:calc(30px*var(--hs))">Oyuncular · ${n}/8</h2>
      <div class="stack">${players.map((p) => playerRow(p, { kick: amOwner })).join('')}</div>
      <p class="small muted" style="margin-top:8px">${esc(mode)}</p>
      ${amOwner ? `<h2 style="margin-top:14px;font-size:calc(30px*var(--hs))">Desteler</h2><div class="stack">${deckList}</div>
        ${n > 2 ? '<p class="small muted">Ev Hali ve Gelecek Planları çiftlere özel, grupta kapalı.</p>' : ''}` : ''}
      <div class="grow" style="min-height:16px"></div>
      ${amOwner ? `<button class="btn pri" data-act="r-start" ${n < 2 || R.busy ? 'disabled' : ''}>Başla</button>`
        : `<p class="muted" style="text-align:center">${esc(rs.players[rs.ownerSlot ?? R.ownerSlot]?.name || 'Oda sahibi')} başlatınca oyun açılacak.</p>`}`;
  }

  function header() {
    const rs = R.rs, g = rs.game;
    const pips = g.rounds.map((r, i) => {
      let cls = '';
      if (i < g.index) cls = rs.mode === 'cift' ? (r.match ? 'y' : 'n') : (r.void ? '' : r.result?.guesses.some((x) => x.match) ? 'y' : 'n');
      return `<span class="pip ${cls} ${i === g.index ? 'c' : ''}"></span>`;
    }).join('');
    const me = O.idxOf(rs, rs.mySlot);
    const score = rs.mode === 'cift' ? g.score : (g.scores[me] ?? 0);
    return `<div class="top"><button class="icon" data-act="r-quit" aria-label="Odadan çık">${I.close}</button>
      <div class="pips" aria-label="Soru ${Math.min(g.index + 1, g.rounds.length)} / ${g.rounds.length}">${pips}</div>
      <div class="score" aria-label="Puan">${score}<span class="muted small">${rs.mode === 'cift' ? 'puan' : 'puanın'}</span></div></div>`;
  }

  const avOfSlot = (slot, size) => av(R.rs.players[slot]?.avatar ?? 0, size);
  const nameOf = (slot) => R.rs.players[slot]?.name || '?';
  const longAns = (t) => (t.length > 16 || Math.max(...String(t).split(/\s+/).map((w) => w.length)) > 9 ? ' long' : '');

  function viewAnswer(t) {
    const rs = R.rs;
    const q = t.question;
    const lead = t.role === 'target'
      ? `<b>${esc(t.targetName)}</b>, bu soru senin hakkında. Kendi cevabını ver.`
      : `Sence <b>${esc(t.targetName)}</b> ne cevap verdi?`;
    const input = q.type === 'f'
      ? `<textarea id="rans" maxlength="80" placeholder="${t.role === 'target' ? 'Cevabın' : 'Tahminin'}" aria-label="Cevap">${esc(R.draft || '')}</textarea>
         <button class="btn pri" data-act="r-send-text" ${R.busy ? 'disabled' : ''}>${t.role === 'target' ? 'Cevabımı kilitle' : 'Tahminimi kilitle'}</button>`
      : `<div class="opts ${q.type === 'b' ? 'two' : ''}">${q.options.map((o, i) => `<button class="opt" data-act="r-pick" data-i="${i}" ${R.busy ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
    const sure = t.role === 'guesser' && O.canUseConfident(rs)
      ? `<button class="sure" data-act="r-sure" aria-pressed="${R.sure}"><span class="coin">2×</span><span><b>Eminim</b><br><span class="small muted">Oyunda bir kez: bilirsen 2 puan, bilemezsen 0.</span></span></button>` : '';
    const canPass = t.role === 'target' && rs.answered.length === 0;
    const rep = rs.mode === 'cift' && rs.game.rounds[rs.game.index].repeat;
    return `${header()}
      <p style="margin:4px 0 14px">${lead}</p>
      <div class="qcard">
        ${rep ? '<span class="badge rep">Tekrar sorusu · defterden</span>' : `<span class="badge">Soru ${t.number} / ${t.total}${rs.mode === 'grup' ? ' · ' + esc(t.targetName) + ' sahnede' : ''}</span>`}
        <p class="q">${esc(t.text)}</p>
      </div>
      <div class="grow" style="min-height:18px"></div>
      <div class="stack">${sure}${input}${canPass ? '<button class="link pass" data-act="r-pass">Bu soruyu pas geç</button>' : ''}</div>`;
  }

  function waitingList() {
    const rs = R.rs;
    return O.activeSlots(rs).map((s) => {
      const done = rs.answered.includes(s);
      const offline = R.live && !R.online.includes(s);
      return `<span style="display:inline-flex;flex-direction:column;align-items:center;gap:2px;margin:4px;opacity:${done ? 1 : 0.45}">
        ${avOfSlot(s, 44)}<span class="small" style="font-weight:800">${esc(nameOf(s))}</span><span class="small muted">${done ? 'Cevapladı' : offline ? 'Bağlantı yok' : 'Düşünüyor'}</span></span>`;
    }).join('');
  }

  function viewWaiting(t) {
    const rs = R.rs;
    const amOwner = rs.mySlot === (rs.ownerSlot ?? R.ownerSlot);
    const left = O.activeSlots(rs).filter((s) => !rs.answered.includes(s)).length;
    const canForce = rs.mode === 'grup' && amOwner && Date.now() - R.answerSince > 60000;
    return `${header()}
      <div class="qcard" style="padding:18px"><p class="q" style="font-size:20px">${esc(t.text)}</p></div>
      <div class="hand-off">
        <p style="font-size:20px;font-weight:700">Cevabın kilitlendi.</p>
        <h1 class="who" style="font-size:calc(clamp(36px,10vw,52px)*var(--hs))">${left === 1 ? 'Bir kişi bekleniyor' : left + ' kişi bekleniyor'}</h1>
        <div style="display:flex;flex-wrap:wrap;justify-content:center">${waitingList()}</div>
      </div>
      ${canForce ? '<button class="btn sec" data-act="r-force">Beklemeden aç</button>' : ''}`;
  }

  function cardsCouple() {
    const rs = R.rs, g = rs.game, r = g.rounds[g.index], q = E.current(g).question;
    const tSlot = O.slotOf(rs, r.target), gSlot = O.slotOf(rs, 1 - r.target);
    const correct = E.answerLabel(q, r.targetAnswer), guess = E.answerLabel(q, r.guess);
    const card = (slot, label, ans) => `<div class="flip ${R.flipped ? 'on' : ''}"><div class="back"><span class="hand" style="font-size:calc(30px*var(--hs))">${esc(nameOf(slot))}</span></div>
      <div class="front">${avOfSlot(slot, 34)}<small>${esc(label)}</small><span class="ans${longAns(ans)}">${esc(ans)}</span></div></div>`;
    return `<div class="reveal">${card(tSlot, E.genitive(nameOf(tSlot)) + ' cevabı', correct)}${card(gSlot, E.genitive(nameOf(gSlot)) + ' tahmini', guess)}</div>`;
  }

  function cardsGroup() {
    const rs = R.rs, g = rs.game, r = g.rounds[g.index], q = G.current(g).question;
    const tSlot = O.slotOf(rs, r.target);
    if (r.void) return `<div class="verdict"><h2>Bu soru puansız</h2><p class="muted">${esc(nameOf(tSlot))} cevap vermedi.</p></div>`;
    const correct = E.answerLabel(q, r.result.target);
    const rows = r.result.guesses.map((x) => {
      const slot = O.slotOf(rs, x.idx);
      const mark = x.match === null ? '<span class="mark" style="background:var(--soft)">?</span>' : `<span class="mark ${x.match ? 'y' : 'n'}">${x.match ? '✓' : '✗'}</span>`;
      return `<li style="align-items:center">${mark}<span style="display:flex;align-items:center;gap:8px">${avOfSlot(slot, 28)}<span><b>${esc(nameOf(slot))}</b>: “${esc(E.answerLabel(q, x.answer) || '—')}”${x.confident ? ' <span class="badge">Eminim</span>' : ''}</span></span></li>`;
    }).join('');
    return `<div class="reveal" style="grid-template-columns:1fr"><div class="flip ${R.flipped ? 'on' : ''}" style="height:150px"><div class="back"><span class="hand" style="font-size:calc(30px*var(--hs))">${esc(nameOf(tSlot))}</span></div>
      <div class="front">${avOfSlot(tSlot, 34)}<small>${esc(E.genitive(nameOf(tSlot)))} cevabı</small><span class="ans${longAns(correct)}">${esc(correct)}</span></div></div></div>
      <ul class="rows">${rows}</ul>`;
  }

  function verdictCouple(t) {
    const rs = R.rs, g = rs.game, r = g.rounds[g.index];
    if (t.step === 'judge') {
      return `<div class="verdict"><h2>Bu sayılır mı?</h2><p class="muted">Yazılar farklı. Ne demek istediğini sen bilirsin, ${esc(t.targetName)}.</p>
        <div class="judge"><button class="btn sec" data-act="r-judge" data-v="0">Sayılmaz</button><button class="btn pri" data-act="r-judge" data-v="1">Sayılır</button></div></div>`;
    }
    if (t.step === 'judging') return `<div class="verdict"><h2>Karar bekleniyor</h2><p class="muted">${esc(t.targetName)} cevabının sayılıp sayılmadığına karar veriyor.</p></div>`;
    if (r.match) return `<div class="verdict ok"><h2>Aynı kafa! +${r.points}</h2><p class="muted">${r.confident ? 'Eminim jetonu işe yaradı.' : 'Bildin, bilindin.'}${r.repeat ? ' Defterdeki bilgi öğrenildi.' : ''}</p></div>`;
    return `<div class="verdict"><h2>Deftere yazıldı</h2><p class="muted">Neden farklı düşündüğünüzü konuşun.${r.confident ? ' Eminim jetonu bu sefer yanılttı.' : ''}</p></div>`;
  }

  function verdictGroup(t) {
    const rs = R.rs, g = rs.game, r = g.rounds[g.index];
    if (t.step === 'judge') {
      const q = G.current(g).question;
      const pend = r.result.guesses.filter((x) => x.match === null);
      return `<div class="verdict" style="text-align:start"><h2 style="text-align:center">Hangileri sayılır?</h2>
        <p class="muted" style="text-align:center">Yazımı tutmayan tahminler. Sayılanları işaretle.</p>
        <div class="stack">${pend.map((x) => {
          const on = R.judgeSel.includes(x.idx);
          return `<button class="deck" data-act="r-jsel" data-idx="${x.idx}" aria-pressed="${on}"><span><b>${esc(nameOf(O.slotOf(rs, x.idx)))}</b><span>“${esc(E.answerLabel(q, x.answer))}”</span></span><span class="tag">${on ? 'Sayılır' : 'Sayılmaz'}</span></button>`;
        }).join('')}</div>
        <button class="btn pri" data-act="r-judge-group" style="margin-top:12px" ${R.busy ? 'disabled' : ''}>Kararı ver</button></div>`;
    }
    if (t.step === 'judging') return `<div class="verdict"><h2>Karar bekleniyor</h2><p class="muted">${esc(t.targetName)} hangi tahminlerin sayılacağına karar veriyor.</p></div>`;
    if (r.void) return '';
    const me = O.idxOf(rs, rs.mySlot);
    const pts = r.points?.[me] ?? 0;
    const hits = r.result.guesses.filter((x) => x.match).length;
    const head = r.target === me
      ? (hits ? `${hits} kişi seni bildi! +${pts}` : 'Kimse bilemedi')
      : (pts ? `Bildin! +${pts}` : 'Bu sefer olmadı');
    return `<div class="verdict ${pts ? 'ok' : ''}"><h2>${esc(head)}</h2></div>`;
  }

  function viewReveal(t) {
    const rs = R.rs;
    const amOwner = rs.mySlot === (rs.ownerSlot ?? R.ownerSlot);
    const last = rs.game.index === rs.game.rounds.length - 1;
    let action = '';
    if (t.step === 'reveal' && R.flipped) {
      if (rs.mode === 'cift') {
        const other = O.activeSlots(rs).find((s) => s !== rs.mySlot);
        action = t.iAmReady
          ? `<p class="muted" style="text-align:center">${esc(nameOf(other))} bekleniyor…</p>`
          : `<button class="btn pri" data-act="r-next" ${R.busy ? 'disabled' : ''}>${last ? 'Sonucu gör' : 'Devam'}</button>`;
      } else {
        action = amOwner
          ? `<button class="btn pri" data-act="r-next" ${R.busy ? 'disabled' : ''}>${last ? 'Sonucu gör' : 'Sonraki soru'}</button>`
          : `<p class="muted" style="text-align:center">${esc(nameOf(rs.ownerSlot ?? R.ownerSlot))} sonraki soruya geçirecek.</p>`;
      }
    }
    return `${header()}
      <div class="qcard" style="padding:18px 18px 16px"><p class="q" style="font-size:20px">${esc(t.text)}</p></div>
      ${rs.mode === 'cift' ? cardsCouple() : cardsGroup()}
      ${R.flipped ? (rs.mode === 'cift' ? verdictCouple(t) : verdictGroup(t)) : ''}
      <div class="grow"></div>${action}`;
  }

  function viewPlay() {
    const t = O.myTurn(R.rs);
    if (t.step === 'answer') return viewAnswer(t);
    if (t.step === 'waiting') return viewWaiting(t);
    if (['reveal', 'judge', 'judging'].includes(t.step)) return viewReveal(t);
    if (t.step === 'spectator') return `${header()}<div class="hand-off"><h1 class="who">İzliyorsun</h1><p class="muted">Bu oyunda oyuncu değilsin.</p></div>`;
    return `${top('Oda', 'r-leave', I.close)}<div class="hand-off"><p>Oyun eşitleniyor…</p></div>`;
  }

  function viewResult() {
    const rs = R.rs, g = rs.game;
    if (!g) return `${top('Sonuç', 'r-leave', I.close)}`;
    const homeBtns = `<div class="stack" style="margin-top:14px"><button class="btn pri" data-act="r-again">Yeni oda</button><button class="btn sec" data-act="r-leave">Ana sayfa</button></div>`;
    if (rs.mode === 'cift') {
      const sum = E.summarize(g);
      const lines = C.highlights({ players: g.players, knows: C.coupleKnows(g), seed: g.seed, mode: 'couple', rows: sum.rows });
      return `${top('Sonuç', 'r-leave', I.close)}
        <div style="text-align:center">
          <div style="display:flex;justify-content:center;gap:6px">${rs.order.map((s) => avOfSlot(s, 56)).join('')}</div>
          <p class="muted" style="font-weight:800;margin:0">${esc(g.players[0])} & ${esc(g.players[1])}</p>
          <h1 style="font-size:calc(58px*var(--hs));color:var(--acc)">${esc(sum.title.name)}</h1>
          <p style="font-size:20px;font-weight:800;margin:2px 0">${sum.score} puan · ${sum.matches}/${sum.total} eşleşme</p>
          <p class="muted">${esc(sum.title.line)}</p>
        </div>
        <div class="stack" style="margin-top:12px">${lines.map((l) => `<div class="entry"><span class="t">${esc(l.text)}</span></div>`).join('')}</div>
        <p class="small muted" style="margin-top:8px">Bilemedikleriniz bu telefondaki Bizim Defter'e yazıldı.</p>
        ${homeBtns}`;
    }
    const sum = G.summarize(g);
    const lines = C.highlights({ players: sum.players, knows: sum.knows, seed: g.seed, mode: 'group', rows: sum.rows });
    const awards = C.awardLines(sum);
    const ranking = sum.ranking.map((p, i) => `<li style="align-items:center"><span class="mark ${i === 0 ? 'y' : ''}" style="${i === 0 ? '' : 'background:var(--soft)'}">${i + 1}</span>
      <span style="display:flex;align-items:center;gap:8px">${avOfSlot(O.slotOf(rs, p.idx), 32)}<b>${esc(p.name)}</b><span class="muted">${p.score} puan</span></span></li>`).join('');
    return `${top('Sonuç', 'r-leave', I.close)}
      <h1 style="text-align:center;color:var(--acc)">${esc(sum.ranking[0].name)} kazandı</h1>
      <ul class="rows" style="margin-top:8px">${ranking}</ul>
      <h2 style="margin-top:18px;font-size:calc(30px*var(--hs))">Kim kimi ne kadar tanıyor?</h2>
      <div class="stack">${lines.map((l) => `<div class="entry"><span class="t">${esc(l.text)}</span></div>`).join('')}</div>
      ${awards.length ? `<h2 style="margin-top:18px;font-size:calc(30px*var(--hs))">Ödüller</h2>
        <div class="stack">${awards.map((a) => `<div class="entry"><span class="badge">${esc(a.title)}</span><br><span class="t">${esc(a.text)}</span></div>`).join('')}</div>` : ''}
      ${homeBtns}`;
  }

  // ---------- olaylar ----------
  function onInput(e) {
    if (e.target.id === 'rans') { if (R) R.draft = e.target.value; return true; }
    if (e.target.id === 'rname') form.name = e.target.value;
    else if (e.target.id === 'rcode') form.code = e.target.value.toUpperCase();
    else return false;
    return true;
  }

  function onClick(act, el) {
    switch (act) {
      case 'r-av': h.openAvatars({ title: 'Avatarını seç', sel: form.avatar, pick: (k) => { form.avatar = k; } }); return true;
      case 'r-create': createRoom(); return true;
      case 'r-join': joinRoom(); return true;
      case 'r-share': share(); return true;
      case 'r-deck': {
        const id = el.dataset.id;
        const has = R.deckIds.includes(id);
        const next = has ? R.deckIds.filter((d) => d !== id) : [...R.deckIds, id];
        R.deckIds = next.length ? next : [id];
        h.draw(); return true;
      }
      case 'r-kick': send('act', { p_kind: 'kick', p_payload: { slot: Number(el.dataset.slot) } }); return true;
      case 'r-start': startGame(); return true;
      case 'r-sure': R.sure = !R.sure; h.draw(); return true;
      case 'r-pick': answer({ i: Number(el.dataset.i) }); return true;
      case 'r-send-text': {
        const v = document.getElementById('rans')?.value || '';
        if (!v.trim()) { h.toast('Önce bir şey yaz.'); return true; }
        answer({ text: v.trim().slice(0, 80) }); return true;
      }
      case 'r-pass': send('act', { p_kind: 'pass', p_payload: {} }, 'Yeni soru geldi.'); return true;
      case 'r-force': send('act', { p_kind: 'force_reveal', p_payload: {} }); return true;
      case 'r-judge': send('act', { p_kind: 'judge', p_payload: { counted: el.dataset.v === '1' } }); return true;
      case 'r-jsel': {
        const idx = Number(el.dataset.idx);
        R.judgeSel = R.judgeSel.includes(idx) ? R.judgeSel.filter((x) => x !== idx) : [...R.judgeSel, idx];
        h.draw(); return true;
      }
      case 'r-judge-group': send('act', { p_kind: 'judge', p_payload: { counted: R.judgeSel.map((i) => O.slotOf(R.rs, i)) } }); return true;
      case 'r-next': send('act', { p_kind: 'next', p_payload: {} }); return true;
      case 'r-quit': h.confirm('Odadan çıkılsın mı?', R?.rs.mode === 'cift' ? 'İkiniz oynarken çıkarsan oyun biter.' : 'Oyun diğerleriyle devam eder.', 'Çık', () => leave()); return true;
      case 'r-leave': leave(); return true;
      case 'r-again': { leaveLocal(); save(null); h.setScreen(openMenu()); return true; }
    }
    return false;
  }

  function answer(a) {
    const rs = R.rs;
    R.draft = '';
    send('submit_answer', { p_round: rs.round, p_answer: a, p_confident: R.sure && O.canUseConfident(rs) });
    h.beep('tap');
  }

  function view(screen) {
    if (screen === 'room-menu') return viewMenu();
    if (!R) return viewMenu();
    if (screen === 'room-lobby') return viewLobby();
    if (screen === 'room-play') return R.rs.game ? viewPlay() : viewLobby();
    if (screen === 'room-result') return viewResult();
    return viewMenu();
  }

  // sayfa arka plandan dönünce hemen eşitle
  document.addEventListener('visibilitychange', () => { if (!document.hidden && R) sync(); });

  return { openMenu, view, onClick, onInput, isOpen: () => !!R, setCode: (c) => { form.code = c; } };
}
