/* ===== Données, stockage, sons, voix ===== */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 8);
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const clone = o => JSON.parse(JSON.stringify(o));
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- Stockage dans le navigateur ---------- */
const DB = {
  db: null, mem: { films: {}, chars: {}, blobs: {}, meta: {} },
  async open() {
    try {
      this.db = await new Promise((ok, ko) => {
        const r = indexedDB.open('studio-dessin-anime', 1);
        r.onupgradeneeded = () => ['films', 'chars', 'blobs', 'meta'].forEach(n => r.result.createObjectStore(n));
        r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); setTimeout(() => ko(new Error('délai')), 5000);
      });
      navigator.storage?.persist?.().catch(() => { });
    } catch (e) { this.db = null; }
  },
  tx(store, mode, fn) { return new Promise((ok, ko) => { const t = this.db.transaction(store, mode), r = fn(t.objectStore(store)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => ko(t.error); }); },
  async get(s, k) { return this.db ? this.tx(s, 'readonly', o => o.get(k)) : this.mem[s][k]; },
  async all(s) { return this.db ? this.tx(s, 'readonly', o => o.getAll()) : Object.values(this.mem[s]); },
  async keys(s) { return this.db ? this.tx(s, 'readonly', o => o.getAllKeys()) : Object.keys(this.mem[s]); },
  async put(s, k, v) { if (this.db) return this.tx(s, 'readwrite', o => o.put(v, k)); this.mem[s][k] = v; },
  async del(s, k) { if (this.db) return this.tx(s, 'readwrite', o => o.delete(k)); delete this.mem[s][k]; },
};
const films = new Map(), chars = new Map(), imgs = new Map(), sons = new Map();
let meta = { lastBackup: 0, changes: 0 };
let prefs = { taille: 'grand', niveau: 'debutant', glisser: 'oui', pas: 40, repet: 300 };
try { Object.assign(prefs, JSON.parse(localStorage.getItem('sda-prefs') || '{}')); } catch (e) { }
const savePrefs = () => { try { localStorage.setItem('sda-prefs', JSON.stringify(prefs)); } catch (e) { } };
const dirty = new Map(); let saveT = 0;
function touch(store, obj) { obj.updated = Date.now(); dirty.set(store + ':' + obj.id, [store, obj]); meta.changes++; clearTimeout(saveT); saveT = setTimeout(flushSave, 350); }
async function flushSave() {
  clearTimeout(saveT); if (!dirty.size) return; const l = [...dirty.values()]; dirty.clear();
  try { for (const [s, o] of l) await DB.put(s, o.id, clone(o)); await DB.put('meta', 'm', clone(meta)); }
  catch (e) { l.forEach(([s, o]) => dirty.has(s + ':' + o.id) || dirty.set(s + ':' + o.id, [s, o])); toast("Attention : l'enregistrement n'a pas marché. L'iPad est peut-être plein.", 6000); }
}
addEventListener('pagehide', flushSave); document.addEventListener('visibilitychange', () => document.hidden && flushSave());

async function saveBlob(buf, type) { const id = uid(); await DB.put('blobs', id, { id, type, buf }); return id; }
function imgOf(id) {
  const e = imgs.get(id); if (e) return e.ready ? e.im : null;
  const o = { im: new Image(), ready: false }; imgs.set(id, o);
  o.p = DB.get('blobs', id).then(b => new Promise(ok => { if (!b) return ok(); o.im.onload = () => { o.ready = true; ok(); refreshThumbs(); }; o.im.onerror = ok; o.im.src = URL.createObjectURL(new Blob([b.buf], { type: b.type })); })).catch(() => { });
  return null;
}
async function importImage(file, max, keepAlpha) {
  const url = URL.createObjectURL(file), im = new Image();
  await new Promise((ok, ko) => { im.onload = ok; im.onerror = () => ko(new Error('image')); im.src = url; });
  const k = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(im.width * k)); cv.height = Math.max(1, Math.round(im.height * k));
  cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
  const type = keepAlpha ? 'image/png' : 'image/jpeg', b = await new Promise(r => cv.toBlob(r, type, .88));
  const id = await saveBlob(await b.arrayBuffer(), type); imgOf(id); await imgs.get(id).p; return id;
}

/* ---------- Son ---------- */
let AC = null, speechOK = false;
function audioMode(m) { try { if (navigator.audioSession) navigator.audioSession.type = m; } catch (e) { } }
function unlock(voixDirecte) { // à appeler dans un toucher
  if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (C) AC = new C(); }
  if (AC && AC.state !== 'running') AC.resume().catch(() => { });
  if (window.speechSynthesis && !speechOK && !voixDirecte) { try { const u = new SpeechSynthesisUtterance('a'); u.volume = 0; u.rate = 2; u.lang = 'fr-FR'; speechSynthesis.speak(u); speechOK = true; } catch (e) { } }
}
function refaireAC() { const a = AC; AC = null; try { a?.close()?.catch?.(() => { }); } catch (e) { } } // après le micro, l'iPad peut laisser l'ancien contexte muet : le prochain toucher en crée un neuf
function envelope(b) { const d = b.getChannelData(0), n = Math.floor(b.sampleRate / 30), out = []; let mx = .001; for (let i = 0; i < d.length; i += n) { let s = 0, e = Math.min(d.length, i + n); for (let j = i; j < e; j++) s += d[j] * d[j]; const r = Math.sqrt(s / (e - i)); out.push(r); if (r > mx) mx = r; } return out.map(v => clamp((v / mx - .12) * 1.5, 0, 1)); }
async function loadSon(id) {
  if (sons.has(id)) return sons.get(id); const b = await DB.get('blobs', id); if (!b || !AC) return null;
  const buf = await AC.decodeAudioData(b.buf.slice(0)), o = { buf, env: envelope(buf) }; sons.set(id, o); return o;
}
function wav(d, sr) {
  const b = new ArrayBuffer(44 + d.length * 2), v = new DataView(b), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + d.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, d.length * 2, true);
  for (let i = 0; i < d.length; i++) v.setInt16(44 + i * 2, clamp(d[i], -1, 1) * 32767, true); return b;
}
const horsLigne = (n, sr) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, n, sr);
const decoder = async blob => horsLigne(1, 44100).decodeAudioData(await blob.arrayBuffer());
function assembler(l, sr) { let n = 0; for (const x of l) n += x.length; const b = horsLigne(1, sr).createBuffer(1, Math.max(1, n), sr), d = b.getChannelData(0); n = 0; for (const x of l) { d.set(x, n); n += x.length; } return b; }
async function nettoyer(src) { // mono, silences coupés, volume remonté
  const sr = 24000, OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const oc = new OC(1, Math.max(1, Math.ceil(src.duration * sr)), sr), n = oc.createBufferSource(); n.buffer = src; n.connect(oc.destination); n.start();
  const d = (await oc.startRendering()).getChannelData(0); let pk = 0; for (const x of d) pk = Math.max(pk, Math.abs(x));
  if (pk < .004) return null; const th = pk * .06; let a = 0, z = d.length - 1; while (a < z && Math.abs(d[a]) < th) a++; while (z > a && Math.abs(d[z]) < th) z--;
  a = Math.max(0, a - sr * .15 | 0); z = Math.min(d.length, z + sr * .25 | 0); const g = Math.min(8, .9 / pk), o = new Float32Array(z - a); for (let i = 0; i < o.length; i++) o[i] = d[a + i] * g;
  return { buf: wav(o, sr), dur: o.length / sr };
}

/* ---------- Voix de synthèse ---------- */
const VOIX = {
  fille: { n: 'Fille', g: 'f', pitch: 1.45, rate: 1 }, garcon: { n: 'Garçon', g: 'f', pitch: 1.2, rate: 1.05 }, femme: { n: 'Femme', g: 'f', pitch: 1, rate: 1 }, homme: { n: 'Homme', g: 'm', pitch: .95, rate: 1 },
  mamie: { n: 'Mamie', g: 'f', pitch: .7, rate: .8 }, papi: { n: 'Papi', g: 'm', pitch: .65, rate: .8 }, robot: { n: 'Robot', g: 'm', pitch: .4, rate: .85 }, monstre: { n: 'Monstre', g: 'm', pitch: .1, rate: .75 }, souris: { n: 'Souris', g: 'f', pitch: 1.95, rate: 1.2 },
};
const RF = /am[ée]lie|audrey|aur[ée]lie|marie|virginie|chantal|julie|\bflo\b|grandma|sandy|shelley|hortense|denise|[ée]lo[iï]se|google|c[ée]line|l[ée]a\b|caroline/i, RM = /thomas|nicolas|daniel|jacques|eddy|grandpa|reed|rocko|\bpaul\b|henri|claude|guillaume|mathieu/i;
function voixFr() {
  if (!window.speechSynthesis) return [];
  const sc = v => (/fr[-_]FR/i.test(v.lang) ? 4 : 0) + (/premium|enhanced|am[ée]lior|premi/i.test(v.name + v.voiceURI) ? 3 : 0) - (/eloquence|eddy|\bflo\b|grandma|grandpa|reed|rocko|sandy|shelley/i.test(v.name + v.voiceURI) ? 2 : 0);
  return speechSynthesis.getVoices().filter(v => /^fr/i.test(v.lang)).sort((a, b) => sc(b) - sc(a));
}
if (window.speechSynthesis) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => { }; }
function choisirVoix(v) {
  const l = voixFr(); let pitch = v.pitch, voice = v.uri && l.find(x => x.voiceURI === v.uri);
  if (!voice) { const g = (VOIX[v.v] || VOIX.femme).g; voice = l.find(x => (g === 'f' ? RF : RM).test(x.name)); if (!voice && l.length) { voice = l[0]; pitch *= g === 'm' && RF.test(voice.name) ? .7 : g === 'f' && RM.test(voice.name) ? 1.25 : 1; } }
  return { voice, pitch: clamp(pitch, 0, 2), rate: clamp(v.rate, .3, 2) };
}
let utterKeep = null, voixVues = 0;
const synthe = () => !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
function parler(text, v, cb = {}, emo) { // à défaut de liste de voix, on demande simplement du français : iOS remplit la liste en retard
  if (!synthe() || !String(text).trim()) return null; const q = choisirVoix(v), S = speechSynthesis, L = phraser(text, emo), me = {}; let fini = false, i = 0; utterKeep = me; speechOK = true; const fin = ok => { if (fini) return; fini = true; if (utterKeep === me) utterKeep = null; cb.end?.(ok); };
  const suite = () => {
    if (utterKeep !== me) return fin(false); if (i >= L.length) return fin(true); const m = L[i], u = me.u = new SpeechSynthesisUtterance(m.t); if (q.voice) u.voice = q.voice; u.lang = q.voice?.lang || 'fr-FR'; u.pitch = clamp(q.pitch * m.p, .05, 2); u.rate = clamp(q.rate * m.r, .3, 2); u.volume = m.v;
    u.onstart = () => { voixVues++; if (!i) cb.start?.(); cb.morceau?.(m.t, dureeTexte(m.t, u.rate) - .2); }; u.onend = () => { i++; suite(); }; u.onerror = () => fin(false); try { S.resume?.(); S.speak(u); } catch (e) { fin(false); }
  };
  if (S.speaking || S.pending) { S.cancel(); setTimeout(suite, 90); } else suite(); return me;
}
function taire() { utterKeep = null; if (window.speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel(); }
const dureeTexte = (s, r = 1) => Math.max(1.3, String(s).length / (14 * r) + .3);

