// Aynı Kafa — tek telefonda oynanan web sürümü.
// Oyun kuralları core/engine.js'de, sorular core/decks.js'de (Expo uygulamasıyla ortak).
import { DECKS, DECK_INFO, PRICES } from './core/decks.js';
import * as E from './core/engine.js';
import { THEMES, availableThemes, getTheme, themeUnlocked, palette, DEFAULT_THEME, themeStyle, followsSystem } from './core/themes.js';
import { avatarSvg, avatarId, avatarUnlocked, avatarsOf, AVATARS } from './core/avatars.js';
import { createRoomMode } from './room.js';

{
  const app = document.getElementById('app');
  const STORE_KEY = 'aynikafa.v1';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const tl = (n) => '₺' + n.toLocaleString('tr-TR');

  // ---------- Kalıcı kayıt (yalnız bu cihazda) ----------
  function loadStore() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (s && s.v === 1) return { avatars: {}, ...s, settings: { theme: DEFAULT_THEME, ...s.settings } };
    } catch (e) { /* depolama kapalı olabilir */ }
    return { v: 1, couples: {}, lastNames: ['', ''], avatars: {}, settings: { sound: true, unlockAll: false, theme: DEFAULT_THEME } };
  }
  let store = loadStore();
  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* yoksay */ }
  }
  const unlocked = (id) => DECKS[id].free || store.settings.unlockAll;
  const themeOpen = (th) => themeUnlocked(th, { testMode: store.settings.unlockAll, owned: store.ownedThemes || [] });

  // ---------- Tema ----------
  const root = document.documentElement;
  const isDark = () => root.dataset.theme === 'dark' || (root.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  let TH = getTheme(store.settings.theme), P = palette(TH, false);
  function applyTheme() {
    let th = getTheme(store.settings.theme);
    if (!themeOpen(th)) th = getTheme(DEFAULT_THEME);
    TH = th; P = palette(th, isDark());
    const st = root.style;
    for (const k of ['bg', 'bg2', 'card', 'ink', 'soft', 'cink', 'csoft', 'acc', 'blue', 'ok', 'line', 'shadow']) st.setProperty('--' + k, P[k]);
    st.setProperty('--acc-dark', P.accDark);
    st.setProperty('--acc2', P.acc2 || P.acc);
    st.setProperty('--bgg', P.bgg || P.bg);
    root.dataset.style = themeStyle(th);
    st.setProperty('--hf', `'${th.head.family}', ${th.id === 'defter' ? 'cursive' : 'sans-serif'}`);
    st.setProperty('--hw', th.head.weight);
    st.setProperty('--hs', th.head.scale);
    st.setProperty('--bf', `'${th.body}', system-ui, sans-serif`);
    st.setProperty('--r', th.radius + 'px');
    st.colorScheme = followsSystem(th) ? (isDark() ? 'dark' : 'light') : 'dark';
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', P.bg);
  }
  applyTheme();
  new MutationObserver(() => { applyTheme(); draw(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { applyTheme(); draw(); });

  // ---------- Avatarlar ----------
  const avatarOpen = (k) => avatarUnlocked(k, { deckOpen: unlocked, plus: store.settings.unlockAll });
  // Kayıtlı avatar artık açık değilse (ör. test modu kapandı) varsayılana döner; kayıt silinmez.
  const avIndex = (name, i) => { const v = store.avatars?.[E.normalize(name)]; return Number.isInteger(v) && avatarOpen(v) ? v : i; };
  const av = (k, size = 56) => `<span class="av" style="width:${size}px;height:${size}px" aria-hidden="true">${avatarSvg(TH.avatar, k, P)}</span>`;
  const avOf = (game, i, size) => av(avIndex(game.players[i], i), size);

  // ---------- Ekran durumu ----------
  let S = {
    screen: 'home', // home setup handoff answer ready reveal result notebook decks
    game: null,
    names: store.lastNames.slice(),
    avs: [0, 1],
    deckIds: ['temel'],
    sure: false,
    flipped: false,
    lastResult: null,
    book: { key: null, filter: 'open' },
  };
  let sheet = null; // {type:'pack', id} | {type:'plus'} | {type:'settings'} | {type:'rules'} | {type:'confirm', ...}
  let discussTimer = null;
  let discussLeft = 0;

  function setS(patch) { S = { ...S, ...patch }; draw(); }

  // ---------- Ses ve titreşim ----------
  let actx = null;
  function beep(kind) {
    if (!store.settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const notes = { flip: [520, 0.06], ok: [660, 0.12, 880, 0.18], no: [300, 0.16, 220, 0.22], tap: [420, 0.04] }[kind];
      let t = actx.currentTime;
      for (let i = 0; i < notes.length; i += 2) {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = kind === 'no' ? 'triangle' : 'sine';
        o.frequency.value = notes[i];
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.18, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + notes[i + 1]);
        o.connect(g).connect(actx.destination);
        o.start(t); o.stop(t + notes[i + 1] + 0.02);
        t += notes[i + 1] * 0.8;
      }
    } catch (e) { /* ses yok */ }
  }
  const buzz = (p) => { try { navigator.vibrate?.(p); } catch (e) { /* yok */ } };

  function confetti() {
    const box = document.createElement('div');
    box.className = 'confetti';
    const colors = ['#e4572e', '#3d5a98', '#f2b134', '#2f7d5b', '#8a4fa3'];
    box.innerHTML = Array.from({ length: 46 }, (_, i) =>
      `<i style="left:${Math.random() * 100}%;background:${colors[i % 5]};animation-delay:${Math.random() * 0.35}s;animation-duration:${1 + Math.random() * 0.8}s"></i>`).join('');
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 2400);
  }

  function toast(msg) {
    document.querySelector('.toast')?.remove();
    const t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  // ---------- Simgeler ----------
  const I = {
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    lock: '<svg viewBox="0 0 24 24" width="14" height="14" style="vertical-align:-2px;stroke:currentColor;fill:none;stroke-width:2.4"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  };

  const HERO = `<svg class="hero" viewBox="0 0 360 230" role="img" aria-label="İki yazı kartı, ikisinde de Deniz yazıyor">
    <ellipse cx="180" cy="214" rx="150" ry="10" fill="var(--shadow)" opacity=".45"/>
    <g transform="rotate(-9 110 115)">
      <rect x="40" y="30" width="140" height="170" rx="16" fill="var(--shadow)" transform="translate(7 7)"/>
      <rect x="40" y="30" width="140" height="170" rx="16" fill="var(--card)" stroke="var(--line)" stroke-width="3"/>
      <path d="M58 150h104M58 170h80" stroke="var(--line)" stroke-width="3" stroke-linecap="round"/>
      <text x="110" y="118" text-anchor="middle" style="font-family:var(--hf);font-weight:var(--hw);font-size:calc(46px*var(--hs))" fill="var(--cink)">Deniz</text>
      <text x="58" y="62" style="font-family:var(--bf);font-weight:800;font-size:13px" fill="var(--csoft)">Selin dedi</text>
    </g>
    <g transform="rotate(8 250 115)">
      <rect x="180" y="30" width="140" height="170" rx="16" fill="var(--shadow)" transform="translate(7 7)"/>
      <rect x="180" y="30" width="140" height="170" rx="16" fill="var(--card)" stroke="var(--line)" stroke-width="3"/>
      <path d="M198 150h104M198 170h70" stroke="var(--line)" stroke-width="3" stroke-linecap="round"/>
      <text x="250" y="118" text-anchor="middle" style="font-family:var(--hf);font-weight:var(--hw);font-size:calc(46px*var(--hs))" fill="var(--cink)">Deniz</text>
      <text x="198" y="62" style="font-family:var(--bf);font-weight:800;font-size:13px" fill="var(--csoft)">Ahmet bildi</text>
    </g>
    <g transform="translate(180 26)">
      <circle r="24" fill="var(--acc)"/>
      <path d="M0 9c-9-6-14-10-14-16a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 6-5 10-14 16z" fill="#fff"/>
    </g>
    <g transform="translate(300 178) rotate(-38)">
      <rect x="-6" y="-46" width="12" height="70" rx="3" fill="#f2b134"/>
      <path d="M-6 24h12l-6 14z" fill="#e8c9a0"/><path d="M-2.5 32h5l-2.5 6z" fill="var(--ink)"/>
      <rect x="-6" y="-52" width="12" height="9" rx="3" fill="var(--acc)"/>
    </g>
  </svg>`;

  // ---------- Ekranlar ----------
  function viewHome() {
    const couples = Object.values(store.couples);
    const open = couples.reduce((n, c) => n + c.notebook.filter((e) => !e.learned).length, 0);
    return `
      <div class="top"><span></span><button class="icon" data-act="settings" aria-label="Ayarlar">${I.gear}</button></div>
      <h1>Aynı Kafa</h1>
      <p class="muted" style="font-size:18px">Aynı soru, gizli iki cevap, aynı anda açılan iki kart. Birbirinizi ne kadar tanıyorsunuz?</p>
      ${HERO}
      <div class="grow"></div>
      <div class="stack">
        <button class="btn pri" data-act="go-setup">Yeni oyun · tek telefon</button>
        <button class="btn sec" data-act="go-room">Odada oyna · 2 ile 8 telefon</button>
        <button class="btn sec" data-act="go-book">Bizim Defter${open ? ` <span class="badge">${open} yeni bilgi</span>` : ''}</button>
        <div class="seg" style="grid-template-columns:repeat(3,minmax(0,1fr))">
          <button data-act="go-decks">Desteler<small>4 deste</small></button>
          <button data-act="go-themes">Temalar<small>${esc(TH.name)}</small></button>
          <button data-act="plus">Plus<small>İkinize tek</small></button>
        </div>
        <button class="link" style="width:100%" data-act="rules">Nasıl oynanır?</button>
      </div>`;
  }

  function viewSetup() {
    const [a, b] = S.names;
    const decks = DECK_INFO.map((d) => {
      const on = S.deckIds.includes(d.id);
      const open = unlocked(d.id);
      const tag = d.free ? '<span class="tag free">Ücretsiz</span>' : open ? '<span class="tag">Açık</span>' : `<span class="tag">${I.lock} ${tl(d.price)}</span>`;
      return `<button class="deck" data-act="deck" data-id="${d.id}" aria-pressed="${on}">
        <span class="dot" style="background:${d.color}"></span>
        <span><b>${esc(d.name)}</b><span>${DECKS[d.id].questions.length} soru · ${esc(d.blurb)}</span></span>${tag}</button>`;
    }).join('');
    const ok = a.trim() && b.trim() && E.normalize(a) !== E.normalize(b) && S.deckIds.length;
    return `
      <div class="top"><button class="icon" data-act="home" aria-label="Geri">${I.back}</button><span class="hand" style="font-size:calc(28px*var(--hs))">Yeni oyun</span><span style="width:44px"></span></div>
      <div class="stack">
        <div>
          <label class="f">Nasıl oynuyorsunuz?</label>
          <div class="seg">
            <button aria-pressed="true">Tek telefon<small>Elden ele geçer</small></button>
            <button aria-pressed="false" data-act="go-room">Odada oyna<small>Herkes kendi telefonundan</small></button>
          </div>
        </div>
        <div>
          <label class="f">Kim oynuyor?</label>
          <div class="names">
            <div><input type="text" id="p1" maxlength="18" autocomplete="off" placeholder="1. oyuncu" value="${esc(a)}" aria-label="Birinci oyuncunun adı">
              <button class="avbtn" data-act="av" data-p="0" aria-label="Birinci oyuncunun avatarını değiştir">${av(S.avs[0], 64)}<span>Avatarı değiştir</span></button></div>
            <div><input type="text" id="p2" maxlength="18" autocomplete="off" placeholder="2. oyuncu" value="${esc(b)}" aria-label="İkinci oyuncunun adı">
              <button class="avbtn" data-act="av" data-p="1" aria-label="İkinci oyuncunun avatarını değiştir">${av(S.avs[1], 64)}<span>Avatarı değiştir</span></button></div>
          </div>
          <p class="small" id="name-warn" style="color:var(--acc)" ${a.trim() && b.trim() && E.normalize(a) === E.normalize(b) ? '' : 'hidden'}>İki farklı ad yazın.</p>
        </div>
        <div>
          <label class="f">Desteler</label>
          <div class="stack">${decks}</div>
        </div>
      </div>
      <div class="grow" style="min-height:16px"></div>
      <button class="btn pri" data-act="start" ${ok ? '' : 'disabled'}>Başla · 10 soru</button>`;
  }

  function header() {
    const g = S.game;
    const pips = g.rounds.map((r, i) => {
      const cls = i < g.index || (i === g.index && g.phase === 'reveal' && r.match !== null) ? (r.match ? 'y' : 'n') : '';
      return `<span class="pip ${cls} ${i === g.index ? 'c' : ''}"></span>`;
    }).join('');
    return `<div class="top"><button class="icon" data-act="quit" aria-label="Oyundan çık">${I.close}</button>
      <div class="pips" aria-label="Soru ${g.index + 1} / 10">${pips}</div>
      <div class="score" aria-label="Puan">${g.score}<span class="muted small">puan</span></div></div>`;
  }

  function viewHandoff() {
    const c = E.current(S.game);
    const who = S.game.phase === 'target' ? c.targetName : c.guesserName;
    const other = S.game.phase === 'target' ? c.guesserName : c.targetName;
    return `${header()}
      <div class="hand-off">
        <p class="muted" style="font-weight:800">Soru ${c.number} / ${c.total}</p>
        <p style="font-size:20px;font-weight:700">Telefonu ver:</p>
        <div>${avOf(S.game, S.game.players.indexOf(who), 96)}</div>
        <h1 class="who">${esc(dative(who))}</h1>
        <p class="muted">${esc(other)} ekrana bakmasın.</p>
      </div>
      <button class="btn pri" data-act="ready">Ben ${esc(who)}, hazırım</button>`;
  }
  const dative = E.dative, gen = E.genitive;

  function viewAnswer() {
    const g = S.game, c = E.current(g);
    const isTarget = g.phase === 'target';
    const q = c.question;
    const lead = isTarget
      ? `<b>${esc(c.targetName)}</b>, bu soru senin hakkında. Kendi cevabını ver.`
      : `<b>${esc(c.guesserName)}</b>, sence ${esc(c.targetName)} ne cevap verdi?`;
    let input;
    if (q.type === 'f') {
      input = `<textarea id="ans" maxlength="60" placeholder="${isTarget ? 'Cevabın' : 'Tahminin'}" aria-label="Cevap"></textarea>
        <button class="btn pri" data-act="send-text">${isTarget ? 'Cevabımı kilitle' : 'Tahminimi kilitle'}</button>`;
    } else {
      input = `<div class="opts ${q.type === 'b' ? 'two' : ''}">${q.options.map((o, i) => `<button class="opt" data-act="pick" data-i="${i}">${esc(o)}</button>`).join('')}</div>`;
    }
    const sure = !isTarget && !g.confidentUsed
      ? `<button class="sure" data-act="sure" aria-pressed="${S.sure}"><span class="coin">2×</span><span><b>Eminim</b><br><span class="small muted">Oyunda bir kez: bilirsen 2 puan, bilemezsen 0.</span></span></button>`
      : '';
    return `${header()}
      <p style="margin:4px 0 14px">${lead}</p>
      <div class="qcard">
        ${c.round.repeat ? '<span class="badge rep">Tekrar sorusu · defterden</span>' : `<span class="badge">${q.type === 'f' ? 'Serbest cevap' : q.type === 'b' ? 'İkili seçim' : 'Çoktan seçmeli'}</span>`}
        <p class="q">${esc(c.text)}</p>
      </div>
      <div class="grow" style="min-height:18px"></div>
      <div class="stack">
        ${sure}
        ${input}
        ${isTarget ? '<button class="link pass" data-act="pass">Bu soruyu pas geç</button>' : ''}
      </div>`;
  }

  function viewReady() {
    const c = E.current(S.game);
    return `${header()}
      <div class="hand-off">
        <p style="font-size:20px;font-weight:700">İki cevap da kilitlendi.</p>
        <h1 class="who" style="font-size:calc(clamp(40px,11vw,60px)*var(--hs))">Birlikte bakın</h1>
        <p class="muted">Telefonu ${esc(c.targetName)} ile ${esc(c.guesserName)} arasına koyun.</p>
      </div>
      <button class="btn pri" data-act="flip">Kartları çevir</button>`;
  }

  const longAns = (t) => (t.length > 16 || Math.max(...t.split(/\s+/).map((w) => w.length)) > 9 ? ' long' : '');
  function viewReveal() {
    const g = S.game, c = E.current(g), r = c.round, q = c.question;
    const correct = E.answerLabel(q, r.targetAnswer), guess = E.answerLabel(q, r.guess);
    const judging = E.needsJudging(g);
    let verdict = '';
    if (S.flipped) {
      if (judging) {
        verdict = `<div class="verdict"><h2>Bu sayılır mı?</h2><p class="muted">Yazılar farklı. İkiniz de “sayılır” diyorsanız puan sizin.</p>
          <div class="judge"><button class="btn sec" data-act="judge" data-v="0">Sayılmaz</button><button class="btn pri" data-act="judge" data-v="1">Sayılır</button></div></div>`;
      } else if (r.match) {
        verdict = `<div class="verdict ok"><h2>Aynı kafa! +${r.points}</h2><p class="muted">${r.confident ? 'Eminim jetonu işe yaradı.' : esc(c.guesserName) + ' bildi.'}${r.repeat ? ' Defterdeki bilgi öğrenildi.' : ''}</p></div>`;
      } else {
        const why = discussLeft > 0
          ? `<p class="hand cd" style="font-size:34px">${discussLeft} sn</p>`
          : `<button class="link" data-act="discuss">Tartış · 30 sn</button>`;
        verdict = `<div class="verdict"><h2>Deftere yazıldı</h2>
          <p>${esc(c.targetName)}, neden “${esc(correct)}”? ${esc(c.guesserName)}, sen neden “${esc(guess)}” dedin?</p>
          ${r.repeat ? `<p class="small muted">Bu soru geçen sefer de soruldu: ${esc(c.targetName)} “${esc(r.repeat.correct)}”, ${esc(c.guesserName)} “${esc(r.repeat.guess)}” demişti.</p>` : ''}
          ${r.confident ? '<p class="small muted">Eminim jetonu bu sefer yanılttı.</p>' : ''}
          ${why}</div>`;
      }
    }
    const last = g.index === g.rounds.length - 1;
    return `${header()}
      <div class="qcard" style="padding:18px 18px 16px"><p class="q" style="font-size:20px">${esc(c.text)}</p></div>
      <div class="reveal">
        <div class="flip ${S.flipped ? 'on' : ''}"><div class="back"><span class="hand" style="font-size:calc(30px*var(--hs))">${esc(c.targetName)}</span></div>
          <div class="front">${avOf(g, c.round.target, 34)}<small>${esc(gen(c.targetName))} cevabı</small><span class="ans${longAns(correct)}">${esc(correct)}</span></div></div>
        <div class="flip ${S.flipped ? 'on' : ''}"><div class="back"><span class="hand" style="font-size:calc(30px*var(--hs))">${esc(c.guesserName)}</span></div>
          <div class="front">${avOf(g, 1 - c.round.target, 34)}<small>${esc(gen(c.guesserName))} tahmini</small><span class="ans${longAns(guess)}">${esc(guess)}</span></div></div>
      </div>
      ${verdict}
      <div class="grow"></div>
      ${S.flipped && !judging ? `<button class="btn pri" data-act="next">${last ? 'Sonucu gör' : 'Sonraki soru'}</button>` : ''}`;
  }

  function viewResult() {
    const sum = S.lastResult;
    const g = S.game;
    const rows = sum.rows.map((r) => `<li><span class="mark ${r.match ? 'y' : 'n'}">${r.match ? '✓' : '!'}</span>
      <span><b>${esc(r.text)}</b><br><span class="small muted">${esc(r.targetName)}: “${esc(r.correct)}” · ${esc(r.guesserName)}: “${esc(r.guess)}”${r.confident ? ' · Eminim' : ''}${r.points === 2 ? ' · +2' : ''}</span></span></li>`).join('');
    return `
      <div class="top"><button class="icon" data-act="home" aria-label="Ana sayfa">${I.close}</button><span class="hand" style="font-size:calc(28px*var(--hs))">Sonuç</span><span style="width:44px"></span></div>
      <div style="text-align:center">
        <div style="display:flex;justify-content:center;gap:6px">${avOf(g, 0, 56)}${avOf(g, 1, 56)}</div>
        <p class="muted" style="font-weight:800;margin:0">${esc(g.players[0])} & ${esc(g.players[1])}</p>
        <h1 style="font-size:calc(58px*var(--hs));color:var(--acc)">${esc(sum.title.name)}</h1>
        <p style="font-size:20px;font-weight:800;margin:2px 0">${sum.score} puan · ${sum.matches}/10 eşleşme</p>
        <p class="muted">${esc(sum.title.line)}</p>
      </div>
      <div class="stack" style="margin-top:14px">
        <button class="btn pri" data-act="again">Yeniden oyna</button>
        <button class="btn sec" data-act="go-book">Bizim Defter · ${sum.misses.length} yeni bilgi</button>
      </div>
      <h2 style="margin-top:22px;font-size:calc(32px*var(--hs))">Paylaşılacak kart</h2>
      <p class="small muted">Instagram hikâyesi boyutunda. Görsele basılı tutarak da kaydedebilirsin.</p>
      <img id="card-img" class="result-img" alt="Paylaşılabilir sonuç kartı" hidden>
      <button class="btn sec" id="save-card" data-act="save-card" hidden>Sonuç kartını kaydet</button>
      <h2 style="margin-top:22px;font-size:calc(32px*var(--hs))">Sorular</h2>
      <ul class="rows">${rows}</ul>`;
  }

  function couplesList() {
    return Object.entries(store.couples).sort((a, b) => (b[1].lastPlayed || '').localeCompare(a[1].lastPlayed || ''));
  }

  function viewBook() {
    const list = couplesList();
    if (!list.length) {
      return `<div class="top"><button class="icon" data-act="home" aria-label="Geri">${I.back}</button><span class="hand" style="font-size:calc(28px*var(--hs))">Bizim Defter</span><span style="width:44px"></span></div>
        <div class="empty grow"><h2>Defter boş</h2><p class="muted">Bir oyun oynayın; bilemediğiniz her cevap doğrusuyla birlikte buraya yazılır. Sonraki oyunlarda bu bilgiler tekrar sorulur.</p></div>
        <button class="btn pri" data-act="go-setup">Yeni oyun</button>`;
    }
    const key = S.book.key && store.couples[S.book.key] ? S.book.key : list[0][0];
    const c = store.couples[key];
    const f = S.book.filter;
    const entries = c.notebook.filter((e) => f === 'all' || (f === 'open' ? !e.learned : e.learned));
    const learned = c.notebook.filter((e) => e.learned).length;
    const picker = list.length > 1
      ? `<div class="tabs" style="margin-bottom:10px">${list.map(([k, v]) => `<button data-act="book-couple" data-k="${esc(k)}" aria-pressed="${k === key}">${esc(v.names[0])} & ${esc(v.names[1])}</button>`).join('')}</div>`
      : '';
    const items = entries.length ? entries.map((e) => `<div class="entry ${e.learned ? 'learned' : ''}">
        <div class="t">${esc(e.text)}</div>
        <div><b>${esc(e.targetName)}:</b> ${esc(e.correct)}</div>
        <div class="small muted">${esc(e.guesserName)} “${esc(e.guess)}” demişti${e.learned ? ' · artık biliyor' : ''}</div>
      </div>`).join('') : `<p class="muted empty">${f === 'learned' ? 'Henüz öğrenilen yok. Tekrar soruları bilinince buraya geçer.' : 'Burada kayıt yok.'}</p>`;
    return `<div class="top"><button class="icon" data-act="home" aria-label="Geri">${I.back}</button><span class="hand" style="font-size:calc(28px*var(--hs))">Bizim Defter</span><span style="width:44px"></span></div>
      ${picker}
      <div style="display:flex;align-items:center;gap:8px">${av(avIndex(c.names[0], 0), 48)}${av(avIndex(c.names[1], 1), 48)}<h2>${esc(c.names[0])} & ${esc(c.names[1])}</h2></div>
      <div class="stats" style="margin:12px 0">
        <div><b>${c.games}</b><span>oyun</span></div><div><b>${c.best}</b><span>en iyi puan</span></div><div><b>${learned}/${c.notebook.length}</b><span>öğrenilen</span></div>
      </div>
      <div class="tabs" style="margin-bottom:12px">
        ${[['open', 'Öğrenilecek'], ['learned', 'Öğrenildi'], ['all', 'Hepsi']].map(([k, l]) => `<button data-act="book-filter" data-k="${k}" aria-pressed="${f === k}">${l}</button>`).join('')}
      </div>
      <div class="stack">${items}</div>
      <div class="grow" style="min-height:20px"></div>
      <button class="link" style="width:100%" data-act="del-couple" data-k="${esc(key)}">Bu çiftin defterini sil</button>`;
  }

  function viewDecks() {
    const cards = DECK_INFO.map((d) => {
      const open = unlocked(d.id);
      const tag = d.free ? '<span class="tag free">Ücretsiz</span>' : open ? '<span class="tag">Açık</span>' : `<span class="tag">${I.lock} ${tl(d.price)}</span>`;
      return `<button class="deck" data-act="pack" data-id="${d.id}"><span class="dot" style="background:${d.color}"></span>
        <span><b>${esc(d.name)}${d.seasonal ? ' · sezonluk' : ''}</b><span>${DECKS[d.id].questions.length} soru · ${esc(d.blurb)}</span></span>${tag}</button>`;
    }).join('');
    return `<div class="top"><button class="icon" data-act="home" aria-label="Geri">${I.back}</button><span class="hand" style="font-size:calc(28px*var(--hs))">Desteler</span><span style="width:44px"></span></div>
      <div class="stack">${cards}</div>
      <div class="note" style="margin-top:16px">Tüm ücretli desteler tek seferde ${tl(PRICES.allPacks)}. Plus aboneliğinde hepsi açık ve iki kişiye birden geçerli.</div>
      <div class="grow" style="min-height:16px"></div>
      <button class="btn pri" data-act="plus">Aynı Kafa Plus'a bak</button>`;
  }

  function themeCard(th, open) {
    const p = palette(th, followsSystem(th) ? isDark() : false);
    const on = TH.id === th.id;
    const modern = themeStyle(th) === 'modern';
    const tag = th.free ? 'Ücretsiz' : open ? (on ? 'Kullanılıyor' : 'Açık') : `Plus · ya da ${tl(th.price)}`;
    const hf = `'${th.head.family}', ${th.id === 'defter' ? 'cursive' : 'sans-serif'}`;
    return `<button class="thm" data-act="theme" data-id="${th.id}" aria-pressed="${on}">
      <span class="band" style="background:${modern ? `linear-gradient(135deg,${p.bg},${p.bgg})` : p.bg};color:${p.ink}">
        <span style="font-family:${hf};font-weight:${th.head.weight};font-size:${Math.round(40 * th.head.scale)}px;line-height:1.05;flex:1">Aynı Kafa</span>
        <span class="av" style="width:46px;height:46px">${avatarSvg(th.avatar, 0, p)}</span><span class="av" style="width:46px;height:46px">${avatarSvg(th.avatar, 1, p)}</span>
      </span>
      <span class="band" style="background:${modern ? `linear-gradient(135deg,${p.bg},${p.bgg})` : p.bg};padding-top:0;gap:6px">
        ${['acc', 'blue', 'ok', 'spark', 'card'].map((k) => `<span style="width:28px;height:28px;border-radius:8px;background:${p[k]};border:1px solid rgba(0,0,0,.12)"></span>`).join('')}
        <span style="margin-inline-start:auto;padding:8px 14px;border-radius:${modern ? 999 : th.radius}px;background:${modern ? `linear-gradient(135deg,${p.acc},${p.acc2})` : p.acc};color:#fff;font-weight:800;font-size:14px;font-family:'${th.body}',sans-serif${modern ? `;box-shadow:0 6px 16px ${p.acc}55` : ''}">Sonraki soru</span>
      </span>
      <span class="meta"><span style="flex:1"><b style="font-size:18px">${esc(th.name)}</b><br><span class="small muted">${esc(th.blurb)}</span></span>
        <span class="tag ${th.free ? 'free' : ''}">${open ? '' : I.lock + ' '}${tag}</span></span>
    </button>`;
  }

  function viewThemes() {
    const list = availableThemes();
    return `<div class="top"><button class="icon" data-act="home" aria-label="Geri">${I.back}</button><span class="hand" style="font-size:calc(28px*var(--hs))">Temalar</span><span style="width:44px"></span></div>
      <p class="muted" style="margin-top:0">Tema yalnız görünümü değiştirir; sorular ve kurallar aynı kalır. Yılbaşı, Sevgililer Günü gibi dönemlik temalar zamanı gelince burada görünür.</p>
      <div class="stack">${list.map((th) => themeCard(th, themeOpen(th))).join('')}</div>
      <div class="grow" style="min-height:16px"></div>
      <button class="btn pri" data-act="plus" style="margin-top:16px">Plus ile bütün temalar</button>`;
  }

  // ---------- Avatar seçme ----------
  // sheet: { type:'avatar', title, sel, pick(k) }. Seçim "Bu avatarı kullan" ile uygulanır.
  function openAvatars({ title, sel, pick }) {
    sheet = { type: 'avatar', title, sel: avatarId(sel), pick };
    draw();
  }
  function avatarSource(group) {
    if (group === 'temel') return { head: 'Herkese açık', line: 'Herkese açık', look: '' };
    if (group === 'plus') return { head: 'Plus ile gelir', line: 'Aynı Kafa Plus ile gelir', look: "Plus'a bak" };
    const name = DECKS[group].name;
    return { head: `${name} destesiyle gelir`, line: `${name} destesiyle gelir`, look: 'Desteye bak' };
  }
  function avatarSheet() {
    const cur = AVATARS[sheet.sel], open = avatarOpen(cur.id), src = avatarSource(cur.group);
    const groups = [...new Set(AVATARS.map((a) => a.group))];
    const grids = groups.map((g) => {
      const list = avatarsOf(g), on = avatarOpen(list[0].id);
      const tag = g === 'temel' ? '' : `<span class="tag">${on ? 'Açık' : I.lock + ' Kilitli'}</span>`;
      return `<div class="avhead"><b>${esc(avatarSource(g).head)}</b>${tag}</div>
        <div class="avgrid">${list.map((a) => `<button class="avopt" id="avp-${a.id}" data-act="av-pick" data-k="${a.id}" aria-pressed="${a.id === cur.id}" aria-label="${esc(a.name)}${on ? '' : ', kilitli'}">
          ${av(a.id, 60)}<span>${esc(a.name)}</span>${on ? '' : `<i class="avlock">${I.lock}</i>`}</button>`).join('')}</div>`;
    }).join('');
    return `<div class="avtop">${av(cur.id, 84)}<div><h2>${esc(sheet.title)}</h2>
        <p><b>${esc(cur.name)}</b><br><span class="small muted">${esc(src.line)}</span></p></div></div>
      <div class="avscroll" data-scroll tabindex="-1">${grids}</div>
      <div class="avfoot">${open ? '<button class="btn pri" data-act="av-use">Bu avatarı kullan</button>'
        : `<button class="btn pri" data-act="av-look">${I.lock} ${src.look}</button>`}</div>`;
  }
  const avatarRow = (group) => `<div class="avrow">${avatarsOf(group).map((a) => av(a.id, 60)).join('')}</div>`;

  // ---------- Alt sayfalar ----------
  const PAY_NOTE = 'Bu deneme sürümünde ödeme kapalı; hiçbir şey satın alınmaz. Mağaza sürümünde App Store ve Google Play üzerinden satılacak.';

  function sheetHTML() {
    if (!sheet) return '';
    let body = '';
    if (sheet.type === 'avatar') body = avatarSheet();
    else if (sheet.type === 'pack') {
      const d = DECKS[sheet.id];
      const open = unlocked(d.id);
      const samples = d.questions.slice(0, 3).map((q) => `<div class="sample">${esc(E.render(q.text, 'Deniz'))}</div>`).join('');
      body = `<h2>${esc(d.name)}</h2><p class="muted">${esc(d.blurb)} ${d.questions.length} soru.</p>
        <p class="f" style="margin-top:14px">Örnek sorular</p><div class="stack">${samples}</div>
        ${avatarsOf(d.id).length ? `<p class="f" style="margin-top:14px">Bu desteyle gelen avatarlar</p>${avatarRow(d.id)}` : ''}
        <div class="stack" style="margin-top:16px">
          ${open ? '<button class="btn pri" data-act="close">Bu deste açık</button>'
            : `<button class="btn pri" data-act="buy">${tl(d.price)} · Desteyi al</button>
               <button class="btn sec" data-act="plus">Plus ile hepsini aç</button>`}
        </div>`;
    } else if (sheet.type === 'theme') {
      const th = getTheme(sheet.id);
      body = `<h2>${esc(th.name)} teması</h2><p class="muted">${esc(th.blurb)} Oynanış değişmez, yalnız görünüm.</p>
        <div style="margin:12px 0">${themeCard(th, false).replace('data-act="theme"', 'data-act="noop"')}</div>
        <div class="stack"><button class="btn pri" data-act="buy">${tl(th.price)} · Temayı al</button>
        <button class="btn sec" data-act="plus">Plus ile bütün temalar</button></div>`;
    } else if (sheet.type === 'plus') {
      const plans = [
        ['yearly', 'Yıllık', tl(PRICES.plusYearly), 'En avantajlı · ayda ' + tl(Math.round(PRICES.plusYearly / 12))],
        ['monthly', 'Aylık', tl(PRICES.plusMonthly), 'İstediğin zaman iptal'],
        ['lifetime', 'Ömür boyu', tl(PRICES.plusLifetime), 'Tek ödeme'],
      ];
      const sel = sheet.plan || 'yearly';
      body = `<h2>Aynı Kafa Plus</h2><p class="muted">İki kişiye tek abonelik: biriniz alır, partnerine de açılır.</p>
        <ul class="feat"><li>Bütün desteler ve her ay yeni sorular</li><li>Tatlı Pop, Gece Masası ve dönemlik temalar</li><li>Destelerin avatarları ve Plus'a özel avatarlar</li><li>Uzaktan düello ve günün sorusu (mağaza sürümünde)</li><li>Kendi sorularınızı yazma</li><li>Defter arşivi, reklamsız</li></ul>
        ${avatarRow('plus')}
        <div class="stack" style="margin-top:14px">${plans.map(([k, n, p, s]) => `<button class="plan" data-act="plan" data-k="${k}" aria-pressed="${sel === k}"><span><b>${n}</b><br><span class="small muted">${s}</span></span><span class="price">${p}</span></button>`).join('')}</div>
        <div class="stack" style="margin-top:14px"><button class="btn pri" data-act="buy">Plus'a geç</button>
        <p class="small muted" style="text-align:center">Fiyatlar başlangıç önerisi, mağazada test edilecek.</p></div>`;
    } else if (sheet.type === 'settings') {
      body = `<h2>Ayarlar</h2>
        <div class="row"><span><b>Ses</b><br><span class="small muted">Kart çevirme ve eşleşme sesleri</span></span><button class="sw" role="switch" data-act="toggle" data-k="sound" aria-checked="${store.settings.sound}" aria-label="Ses"></button></div>
        <div class="row"><span><b>Test modu</b><br><span class="small muted">Ücretli desteleri, temaları ve avatarları ödeme olmadan aç (yalnız deneme için)</span></span><button class="sw" role="switch" data-act="toggle" data-k="unlockAll" aria-checked="${store.settings.unlockAll}" aria-label="Test modu"></button></div>
        <div class="note" style="margin:12px 0">Defter ve skorlar yalnız bu cihazda, bu tarayıcıda tutulur. Oda modunda adın, avatarın ve cevapların oyun boyunca sunucuda tutulur; oda kapandıktan sonra en geç 24 saat içinde silinir.</div>
        <button class="btn sec" data-act="wipe">Bütün verileri sil</button>`;
    } else if (sheet.type === 'rules') {
      body = `<h2>Nasıl oynanır?</h2>
        <ol class="feat" style="padding-inline-start:22px">
          <li>Her oyun 10 soru. Soru sırayla birinizin hakkında: 5 soru birinize, 5 soru diğerinize.</li>
          <li>Telefon önce sorunun sahibine gider, kendi cevabını gizlice verir.</li>
          <li>Sonra diğerine gider, o da tahminini gizlice verir.</li>
          <li>Kartları birlikte çevirirsiniz. Aynıysa 1 puan.</li>
          <li><b>Eminim</b> jetonu oyunda bir kez: tahmin doğruysa 2 puan, yanlışsa 0.</li>
          <li>Serbest cevaplarda yazılar farklıysa ikiniz karar verirsiniz: “sayılır” mı?</li>
          <li>Bir soruyu istemezseniz pas geçin; puan değişmez.</li>
          <li>Bilemediğiniz her cevap <b>Bizim Defter</b>'e yazılır ve sonraki oyunlarda tekrar sorulur.</li>
        </ol>
        <p class="muted">Kaybeden yok: puanı birlikte topluyorsunuz.</p>
        <button class="btn pri" data-act="close" style="margin-top:12px">Anladım</button>`;
    } else if (sheet.type === 'confirm') {
      body = `<h2>${esc(sheet.title)}</h2><p>${esc(sheet.text)}</p>
        <div class="judge" style="margin-top:14px"><button class="btn sec" data-act="close">Vazgeç</button><button class="btn pri" data-act="confirm">${esc(sheet.ok)}</button></div>`;
    } else if (sheet.type === 'paynote') {
      body = `<h2>Ödeme kapalı</h2><p>${PAY_NOTE}</p><p class="muted small">Denemek için Ayarlar'daki test modunu açıp ücretli desteleri, temaları ve avatarları ücretsiz deneyebilirsin.</p>
        <div class="judge" style="margin-top:14px"><button class="btn sec" data-act="close">Tamam</button><button class="btn pri" data-act="settings">Test modu</button></div>`;
    }
    return `<div class="sheet-bg" data-act="bg"><div class="sheet${sheet.type === 'avatar' ? ' avsheet' : ''}" role="dialog" aria-modal="true">
      <div style="display:flex;justify-content:flex-end;margin:-8px -6px 0 0"><button class="icon" data-act="close" aria-label="Kapat">${I.close}</button></div>${body}</div></div>`;
  }

  // ---------- Oda modu ----------
  const room = createRoomMode({
    esc, av, I, toast, beep, buzz, confetti, openAvatars,
    draw: () => draw(),
    setScreen: (screen) => { if (screen !== 'room-menu' && sheet?.type === 'avatar') sheet = null; if (S.screen !== screen) setS({ screen }); else draw(); },
    currentScreen: () => S.screen,
    goHome: () => { sheet = null; setS({ screen: 'home' }); },
    getStore: () => store,
    saveStore: () => saveStore(),
    unlocked: (id) => unlocked(id),
    avIndex: (name, i) => avIndex(name, i),
    confirm: (title, text, ok, fn) => { sheet = { type: 'confirm', title, text, ok, run: 'fn', fn }; draw(); },
  });

  // ---------- Çizim ----------
  const roomView = () => room.view(S.screen);
  const VIEWS = { 'room-menu': roomView, 'room-lobby': roomView, 'room-play': roomView, 'room-result': roomView, themes: viewThemes, home: viewHome, setup: viewSetup, handoff: viewHandoff, answer: viewAnswer, ready: viewReady, reveal: viewReveal, result: viewResult, notebook: viewBook, decks: viewDecks };

  let lastScreen = null;
  function draw() {
    if (S.screen !== lastScreen) { lastScreen = S.screen; window.scrollTo(0, 0); }
    const focused = document.activeElement?.id;
    const caret = focused && document.activeElement.selectionStart;
    const scrolled = app.querySelector('[data-scroll]')?.scrollTop || 0;
    app.innerHTML = (VIEWS[S.screen] || viewHome)() + sheetHTML();
    if (scrolled) { const box = app.querySelector('[data-scroll]'); if (box) box.scrollTop = scrolled; }
    if (focused) {
      const el = document.getElementById(focused);
      if (el?.classList.contains('avopt')) el.focus({ preventScroll: true });
      else if (el && el.tagName !== 'BUTTON') { el.focus(); try { el.setSelectionRange(caret, caret); } catch (e) { /* yok */ } }
    }
    if (S.screen === 'result') drawCard();
    snapshot();
  }

  // ---------- Paylaşılabilir sonuç kartı (9:16) ----------
  let cardBlob = null;
  function svgImage(svg) {
    return new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  }
  async function drawCard() {
    const sum = S.lastResult, g = S.game;
    if (!sum || !g) return;
    const th = TH, p = palette(th, false);
    const HF = `'${th.head.family}', ${th.id === 'defter' ? 'cursive' : 'sans-serif'}`, BF = `'${th.body}', sans-serif`, hs = th.head.scale;
    try { await document.fonts.load(`${th.head.weight} 80px ${HF}`); await document.fonts.load(`800 40px ${BF}`); await document.fonts.load(`700 40px ${BF}`); } catch (e) { /* yedek font */ }
    const W = 1080, H = 1920;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d');
    const modern = themeStyle(th) === 'modern';
    if (modern) {
      const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, p.bg); gr.addColorStop(1, p.bgg || p.bg);
      x.fillStyle = gr;
    } else x.fillStyle = p.bg;
    x.fillRect(0, 0, W, H);
    x.fillStyle = p.bg2; x.fillRect(0, H - 360, W, 360);
    const hand = (px) => { x.font = `${th.head.weight} ${Math.round(px * hs)}px ${HF}`; };
    const sans = (px, w = 800) => { x.font = `${w} ${px}px ${BF}`; };
    x.textAlign = 'center';
    const [a0, a1] = await Promise.all([0, 1].map((i) => svgImage(avatarSvg(th.avatar, avIndex(g.players[i], i), p))));
    if (a0) x.drawImage(a0, W / 2 - 170, 90, 150, 150);
    if (a1) x.drawImage(a1, W / 2 + 20, 90, 150, 150);
    sans(44, 800); x.fillStyle = p.soft; x.fillText(`${g.players[0]} & ${g.players[1]}`, W / 2, 300);
    hand(140); x.fillStyle = th.id === 'pop' ? p.ok : p.acc; x.fillText(sum.title.name, W / 2, 440);
    sans(56); x.fillStyle = p.ink; x.fillText(`${sum.score} puan · ${sum.matches}/10 eşleşme`, W / 2, 530);
    const r = Math.max(12, th.radius * 2);
    const card = (cx, rot, label, text) => {
      x.save(); x.translate(cx, 1060); x.rotate(modern ? 0 : rot);
      if (modern) { x.shadowColor = 'rgba(0,0,0,.18)'; x.shadowBlur = 40; x.shadowOffsetY = 16; }
      else { x.fillStyle = p.shadow; roundRect(x, -190 + 14, -230 + 14, 380, 460, r); x.fill(); }
      x.fillStyle = p.card; roundRect(x, -190, -230, 380, 460, r); x.fill();
      x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0;
      x.strokeStyle = p.line; x.lineWidth = modern ? 3 : 6; x.stroke();
      x.fillStyle = p.csoft; sans(32); x.fillText(label, 0, -160);
      x.fillStyle = p.cink; x.font = `${th.head.weight} ${fit(x, text, 320, Math.round(96 * hs), HF, th.head.weight)}px ${HF}`; x.fillText(text, 0, 40);
      x.restore();
    };
    const h = sum.highlight;
    if (h) {
      sans(38, 700); x.fillStyle = p.soft; x.fillText('En çok konuşturan soru', W / 2, 640);
      x.fillStyle = p.ink; sans(46, 800); wrap(x, h.text, W / 2, 710, 920, 58);
      card(W / 2 - 210, -0.08, `${h.targetName} dedi`, h.correct);
      card(W / 2 + 210, 0.07, `${h.guesserName} tahmin etti`, h.guess);
    } else {
      sans(40, 700); x.fillStyle = p.ink; x.fillText('Bütün sorular eşleşti!', W / 2, 660);
      card(W / 2 - 210, -0.08, g.players[0], 'Aynı');
      card(W / 2 + 210, 0.07, g.players[1], 'Kafa');
    }
    hand(120); x.fillStyle = th.id === 'pop' ? p.blue : p.ink; x.fillText('Aynı Kafa', W / 2, H - 200);
    sans(36, 700); x.fillStyle = th.id === 'pop' ? p.csoft : p.soft; x.fillText('Birbirinizi ne kadar tanıyorsunuz?', W / 2, H - 130);
    const img = document.getElementById('card-img');
    if (!img) return;
    img.src = cv.toDataURL('image/png'); img.hidden = false;
    cv.toBlob((bl) => { cardBlob = bl; });
    const dl = await window.claude?.use?.('downloads').catch(() => null);
    const btn = document.getElementById('save-card');
    if (btn && dl) btn.hidden = false;
    else if (btn && canShareFiles()) { btn.textContent = 'Sonuç kartını paylaş'; btn.hidden = false; }
  }
  function canShareFiles() {
    try { return !!navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'])], 'a.png', { type: 'image/png' })] }); } catch (e) { return false; }
  }
  function roundRect(x, l, t, w, h, r) { x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }
  function fit(x, text, max, start, hf, w) { let px = start; do { x.font = `${w} ${px}px ${hf}`; px -= 4; } while (x.measureText(text).width > max && px > 30); return px + 4; }
  function wrap(x, text, cx, y, max, lh) {
    const words = text.split(' '); let line = '';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > max && line) { x.fillText(line, cx, y); y += lh; line = w; } else line = t; }
    x.fillText(line, cx, y);
  }

  // ---------- Oyun eylemleri ----------
  function startGame() {
    const names = S.names.map((n) => n.trim());
    const key = E.coupleKey(names);
    const couple = store.couples[key];
    try {
      const game = E.createGame({ players: names, deckIds: S.deckIds.filter(unlocked), seed: Date.now() >>> 0, notebook: couple ? couple.notebook : [] });
      store.lastNames = names;
      store.avatars = { ...(store.avatars || {}), [E.normalize(names[0])]: S.avs[0], [E.normalize(names[1])]: S.avs[1] };
      saveStore();
      setS({ game, screen: 'handoff', sure: false, flipped: false });
    } catch (e) { toast(e.message); }
  }

  function afterTarget(game) { setS({ game, screen: 'handoff', sure: false }); }
  function afterGuess(game) { setS({ game, screen: 'ready', sure: false, flipped: false }); }

  function submit(answer) {
    const g = S.game;
    try {
      if (g.phase === 'target') afterTarget(E.answerTarget(g, answer));
      else afterGuess(E.answerGuess(g, answer, S.sure));
      beep('tap');
    } catch (e) { toast(e.message); }
  }

  function doFlip() {
    setS({ screen: 'reveal', flipped: false });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      beep('flip');
      S.flipped = true;
      document.querySelectorAll('.flip').forEach((f) => f.classList.add('on'));
      setTimeout(() => { draw(); feedback(); }, 650);
    }));
  }

  function feedback() {
    const r = S.game.rounds[S.game.index];
    if (r.match === true) { beep('ok'); buzz([30, 40, 60]); confetti(); }
    else if (r.match === false) { beep('no'); buzz(120); document.querySelector('.verdict')?.classList.add('shake'); }
  }

  function stopDiscuss() { clearInterval(discussTimer); discussTimer = null; discussLeft = 0; }

  function nextRound() {
    stopDiscuss();
    document.querySelectorAll('.confetti').forEach((c) => c.remove());
    const g = E.next(S.game);
    if (g.phase === 'done') {
      const key = E.coupleKey(g.players);
      store.couples[key] = E.recordGame(store.couples[key] || E.emptyCouple(g.players), g);
      saveStore();
      setS({ game: g, screen: 'result', lastResult: E.summarize(g), book: { key, filter: 'open' } });
    } else setS({ game: g, screen: 'handoff', flipped: false });
  }

  // ---------- Olaylar ----------
  app.addEventListener('input', (e) => {
    if (room.onInput(e)) { snapshot(); return; }
    if (e.target.id === 'p1' || e.target.id === 'p2') {
      const names = S.names.slice();
      names[e.target.id === 'p1' ? 0 : 1] = e.target.value;
      S = { ...S, names };
      const btn = app.querySelector('[data-act=start]');
      const ok = names[0].trim() && names[1].trim() && E.normalize(names[0]) !== E.normalize(names[1]) && S.deckIds.length;
      if (btn) btn.disabled = !ok;
      const warn = document.getElementById('name-warn');
      if (warn) warn.hidden = !(names[0].trim() && names[1].trim() && E.normalize(names[0]) === E.normalize(names[1]));
      snapshot();
    }
  });
  app.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'ans' && !e.shiftKey) { e.preventDefault(); app.querySelector('[data-act=send-text]')?.click(); }
    if (e.key === 'Enter' && e.target.id === 'rans' && !e.shiftKey) { e.preventDefault(); app.querySelector('[data-act=r-send-text]')?.click(); }
  });

  app.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'bg' && e.target !== el) return; // sayfanın içine tıklama
    if (act.startsWith('r-') && room.onClick(act, el)) return;
    switch (act) {
      case 'home': stopDiscuss(); sheet = null; setS({ screen: 'home' }); break;
      case 'go-setup': { sheet = null; const names = S.names.some((n) => n) ? S.names : store.lastNames.slice(); setS({ screen: 'setup', names, avs: names.map((n, i) => avIndex(n, i)) }); break; }
      case 'go-themes': sheet = null; setS({ screen: 'themes' }); break;
      case 'av': {
        const i = +el.dataset.p, name = S.names[i].trim();
        openAvatars({ title: name ? `${gen(name)} avatarı` : `${i + 1}. oyuncunun avatarı`, sel: S.avs[i], pick: (k) => { const avs = S.avs.slice(); avs[i] = k; S = { ...S, avs }; } });
        break;
      }
      case 'av-pick': sheet = { ...sheet, sel: +el.dataset.k }; draw(); break;
      case 'av-use': if (avatarOpen(sheet.sel)) { sheet.pick(sheet.sel); beep('tap'); } sheet = null; draw(); break;
      case 'av-look': { const { group } = AVATARS[sheet.sel]; sheet = group === 'plus' ? { type: 'plus', plan: 'yearly', back: sheet } : { type: 'pack', id: group, back: sheet }; draw(); break; }
      case 'theme': {
        const th = getTheme(el.dataset.id);
        if (!themeOpen(th)) { sheet = { type: 'theme', id: th.id }; draw(); break; }
        store.settings.theme = th.id; saveStore(); applyTheme(); sheet = null; draw(); toast(th.name + ' teması açıldı.');
        break;
      }
      case 'go-book': sheet = null; setS({ screen: 'notebook' }); break;
      case 'go-decks': setS({ screen: 'decks' }); break;
      case 'settings': sheet = { type: 'settings' }; draw(); break;
      case 'rules': sheet = { type: 'rules' }; draw(); break;
      case 'plus': sheet = { type: 'plus', plan: 'yearly' }; draw(); break;
      case 'plan': sheet = { ...sheet, plan: el.dataset.k }; draw(); break;
      case 'pack': sheet = { type: 'pack', id: el.dataset.id }; draw(); break;
      case 'buy': sheet = { type: 'paynote' }; draw(); break;
      case 'close': case 'bg': sheet = sheet?.back || null; draw(); break; // desteden avatar seçimine geri döner
      case 'go-room': sheet = null; setS({ screen: room.openMenu() }); break;
      case 'toggle': store.settings[el.dataset.k] = !store.settings[el.dataset.k]; saveStore();
        if (!store.settings.unlockAll) S.deckIds = S.deckIds.filter(unlocked).length ? S.deckIds.filter(unlocked) : ['temel'];
        S.avs = S.avs.map((k, i) => (avatarOpen(k) ? k : i));
        applyTheme(); draw(); break;
      case 'wipe': sheet = { type: 'confirm', title: 'Bütün veriler silinsin mi?', text: 'Defterler, skorlar ve ayarlar bu cihazdan silinir. Geri alınamaz.', ok: 'Sil', run: 'wipe' }; draw(); break;
      case 'del-couple': sheet = { type: 'confirm', title: 'Defter silinsin mi?', text: 'Bu çiftin defteri ve skorları bu cihazdan silinir. Geri alınamaz.', ok: 'Sil', run: 'del', key: el.dataset.k }; draw(); break;
      case 'confirm':
        if (sheet.run === 'wipe') { try { localStorage.removeItem(STORE_KEY); } catch (er) { /* yok */ } store = loadStore(); applyTheme(); S = { ...S, names: ['', ''], avs: [0, 1], deckIds: ['temel'] }; toast('Veriler silindi.'); }
        if (sheet.run === 'del') { delete store.couples[sheet.key]; saveStore(); S = { ...S, book: { key: null, filter: 'open' } }; }
        if (sheet.run === 'quit') { stopDiscuss(); S = { ...S, game: null, screen: 'home' }; }
        if (sheet.run === 'fn') { const fn = sheet.fn; sheet = null; draw(); fn(); break; }
        sheet = null; draw(); break;
      case 'deck': {
        const id = el.dataset.id;
        if (!unlocked(id)) { sheet = { type: 'pack', id }; draw(); break; }
        const has = S.deckIds.includes(id);
        const deckIds = has ? S.deckIds.filter((d) => d !== id) : [...S.deckIds, id];
        setS({ deckIds: deckIds.length ? deckIds : [id] });
        break;
      }
      case 'start': startGame(); break;
      case 'ready': setS({ screen: 'answer', sure: false }); break;
      case 'pick': submit({ i: Number(el.dataset.i) }); break;
      case 'send-text': {
        const v = document.getElementById('ans')?.value || '';
        if (!v.trim()) { toast('Önce bir şey yaz.'); break; }
        submit({ text: v });
        break;
      }
      case 'sure': setS({ sure: !S.sure }); break;
      case 'pass': try { setS({ game: E.pass(S.game) }); toast('Yeni soru geldi.'); } catch (er) { toast(er.message); } break;
      case 'flip': doFlip(); break;
      case 'judge': setS({ game: E.judge(S.game, el.dataset.v === '1') }); feedback(); break;
      case 'discuss':
        discussLeft = 30; draw();
        discussTimer = setInterval(() => { discussLeft -= 1; if (discussLeft <= 0) stopDiscuss(); if (S.screen === 'reveal') draw(); }, 1000);
        break;
      case 'next': nextRound(); break;
      case 'quit': sheet = { type: 'confirm', title: 'Oyundan çıkılsın mı?', text: 'Bu oyunun puanı ve cevapları kaydedilmez.', ok: 'Çık', run: 'quit' }; draw(); break;
      case 'again': setS({ screen: 'setup', names: S.game.players.slice(), avs: S.game.players.map((n, i) => avIndex(n, i)) }); break;
      case 'book-couple': setS({ book: { ...S.book, key: el.dataset.k } }); break;
      case 'book-filter': setS({ book: { ...S.book, filter: el.dataset.k } }); break;
      case 'save-card': saveCard(); break;
    }
  });

  async function saveCard() {
    const dl = await window.claude?.use?.('downloads').catch(() => null);
    if (!dl && cardBlob && canShareFiles()) {
      try { await navigator.share({ files: [new File([cardBlob], 'ayni-kafa-sonuc.png', { type: 'image/png' })], title: 'Aynı Kafa' }); }
      catch (er) { if (er?.name !== 'AbortError') toast('Kart paylaşılamadı.'); }
      return;
    }
    if (!dl || !cardBlob) { toast('Kart bu görünümde kaydedilemiyor; görsele basılı tutup kaydedebilirsin.'); return; }
    try { await dl.save({ filename: 'ayni-kafa-sonuc.png', data: cardBlob }); toast('Kart kaydedildi.'); }
    catch (er) {
      if (er?.code === 'declined') return;
      if (er?.code === 'host_unavailable') toast('Bu uygulama dosya kaydedemiyor; sayfayı tarayıcıda aç.');
      else toast('Kart kaydedilemedi.');
    }
  }

  // ---------- Sayfa yenilenince oyunu koru ----------
  function snapshot() {
    window.claude?.hot?.snapshot?.(() => ({ S: { ...S, flipped: S.screen === 'reveal' }, sheet: null }));
  }
  function start(data) {
    if (data && data.S && data.S.screen) {
      S = { ...S, ...data.S };
      if (S.game && !E.current(S.game) && S.screen !== 'result') S = { ...S, screen: 'home', game: null };
    }
    if (String(S.screen).startsWith('room-')) S = { ...S, screen: room.openMenu() };
    // Oda bağlantısı: ?oda=KOD
    const code = new URLSearchParams(location.search).get('oda');
    if (code && /^[A-Za-z0-9]{5}$/.test(code)) S = { ...S, screen: room.openMenu(code.toUpperCase()) };
    draw();
  }
  const hot = window.claude?.hot;
  if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});

  // Telefona uygulama olarak eklendiğinde çevrimdışı çalışsın (claude.ai sayfasında bu kısım devre dışı kalır)
  if ('serviceWorker' in navigator && window.top === window && !window.claude && /^(https:|http:\/\/localhost)/.test(location.href)) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* çevrimdışı mod yok */ });
  }
}
