// Oda modu bağlantısı (Supabase). Oyun kuralları burada değil, core/online.js'de.
//
// Uygulamaya yalnız proje adresi ve herkese açık (publishable) anahtar girer; güvenliği
// sunucudaki erişim kuralları sağlar. Gizli anahtar ve veritabanı şifresi asla buraya yazılmaz.
//
// Yerel deneme: sayfa localhost'tan açılıp adrese ?backend=http://localhost:8787 eklenirse
// Supabase yerine test sunucusu kullanılır (yalnız geliştirme için, canlıda devre dışı).

export const SUPABASE_URL = 'https://pfhezztrrzgdaepqxgyf.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_ypGcfY25eSEbNIEqciZxug_-6C2tx_U';

export { ERRORS, errorText } from './core/room-errors.js';

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (window.supabase?.createClient) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('baglanti_yok'));
    document.head.appendChild(s);
  });
}

function testBackendUrl() {
  try {
    const b = new URL(location.href).searchParams.get('backend');
    if (!b) return null;
    const u = new URL(b);
    const local = (h) => h === 'localhost' || h === '127.0.0.1';
    return local(location.hostname) && local(u.hostname) ? u.origin : null;
  } catch (e) {
    return null;
  }
}

/** Supabase bağlantısı. Döner: { rpc, subscribe, userId } */
async function supabaseNet() {
  await loadScript(new URL('./vendor/supabase.js', import.meta.url).href);
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'aynikafa.auth' },
  });
  let { data: { session } } = await sb.auth.getSession();
  if (!session) {
    const { data, error } = await sb.auth.signInAnonymously();
    if (error) throw new Error('giris_gerekli');
    session = data.session;
  }
  await sb.realtime.setAuth(session.access_token);
  sb.auth.onAuthStateChange((_e, s) => { if (s?.access_token) sb.realtime.setAuth(s.access_token); });

  async function rpc(fn, args) {
    let { data, error } = await sb.rpc(fn, args);
    if (error && /JWT|jwt|token/.test(error.message || '')) {
      // oturum silinmiş olabilir (30 gün kullanılmayan anonim kullanıcılar temizlenir): yeniden giriş
      await sb.auth.signOut().catch(() => {});
      const r = await sb.auth.signInAnonymously();
      if (r.error) throw new Error('giris_gerekli');
      await sb.realtime.setAuth(r.data.session.access_token);
      ({ data, error } = await sb.rpc(fn, args));
    }
    if (error) throw new Error(error.message || 'hata');
    return data;
  }

  function subscribe(roomId, { onEvent, onPresence, onStatus, meta }) {
    const ch = sb.channel('room:' + roomId, { config: { private: true, presence: { key: String(meta?.slot ?? '') } } });
    ch.on('broadcast', { event: 'hamle' }, (msg) => onEvent?.(msg.payload));
    ch.on('presence', { event: 'sync' }, () => {
      const st = ch.presenceState();
      onPresence?.(Object.keys(st).map(Number).filter((n) => Number.isInteger(n)));
    });
    ch.subscribe(async (status) => {
      onStatus?.(status);
      if (status === 'SUBSCRIBED' && meta) await ch.track(meta).catch(() => {});
    });
    return () => { sb.removeChannel(ch); };
  }

  return { rpc, subscribe, userId: session.user.id, kind: 'supabase' };
}

/** Yerel test sunucusu: yalnız rpc, canlı kanal yok (oyun sık yoklamayla ilerler). */
async function testNet(origin) {
  let uid = sessionStorage.getItem('aynikafa.testuid');
  if (!uid) { uid = crypto.randomUUID(); sessionStorage.setItem('aynikafa.testuid', uid); }
  async function rpc(fn, args) {
    const res = await fetch(origin + '/rpc/' + fn, { method: 'POST', headers: { 'content-type': 'application/json', 'x-test-user': uid }, body: JSON.stringify(args) });
    const body = await res.json();
    if (!res.ok) throw new Error(body.message || 'hata');
    return body.data;
  }
  return { rpc, subscribe: (_room, { onStatus }) => { onStatus?.('CHANNEL_ERROR'); return () => {}; }, userId: uid, kind: 'test' };
}

let netPromise = null;
/** Bağlantıyı bir kez kurar, sonra aynısını verir. */
export function getNet() {
  if (!netPromise) {
    const test = testBackendUrl();
    netPromise = (test ? testNet(test) : supabaseNet()).catch((e) => { netPromise = null; throw e; });
  }
  return netPromise;
}
