// Pilou : compagnon virtuel, tout sur l'appareil.
// Slime en WebGL (slime.js), 100 expressions (expressions.js), sons en WebAudio, cerveau = petit modèle de langage dans le navigateur (WebLLM, WebGPU).
import { Slime, COULEURS, MATIERES, DEDANS, FORMES, TETES, YEUX, DEFAUT } from './slime.js';
import { Repas } from './repas.js';
import { EXPRESSIONS, FAMILLES, parNom } from './expressions.js';
const $ = s => document.querySelector(s);
const hasard = a => a[Math.random() * a.length | 0];
const L = { get: (k, d) => { try { const v = localStorage.getItem('pilou-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem('pilou-' + k, JSON.stringify(v)); } catch {} } };

/* ───────────── Profils : chacun a son carnet, ses conversations et son slime ───────────── */
let profils = L.get('profils', null);
if (!profils) { profils = { actif: 'p1', liste: ['p1'] }; const v = L.get('carnet', null); if (v) L.set('carnet-p1', v); L.set('profils', profils); try { localStorage.removeItem('pilou-carnet'); localStorage.removeItem('pilou-histo'); } catch {} }
const P = { get: (k, d) => L.get(k + '-' + profils.actif, d), set: (k, v) => L.set(k + '-' + profils.actif, v) };
const carnetVide = () => ({ prenom: '', age: 0, faits: [], posees: [] });
let look = { ...DEFAUT, nom: 'Pilou', ...P.get('look', {}) };
const nom = () => look.nom || 'Pilou';

/* ───────────── Expressions et animation ───────────── */
const FAMILLE = {
  content: ['Content', 'Souriant', 'Serein', 'Détendu'], rire: ['Mort de rire', 'Hilare', 'Pouffe', 'Radieux', 'Très joyeux'], calin: ['Câlin', 'Reconnaissant'], amour: ['Amoureux', 'Bisou', 'Attendri', 'Bisou en clin d\'œil'],
  surpris: ['Surpris', 'Très surpris', 'Stupéfait', 'Bouche bée'], curieux: ['Curieux', 'Attentif', 'Intrigué'], pense: ['Réfléchit', 'Concentré', 'Rêveur', 'Très concentré'], boude: ['Boudeur', 'Vexé', 'Agacé', 'Fâché'],
  triste: ['Triste', 'Peiné', 'Très triste', 'Désolé'], dort: ['Endormi'], miam: ['Se régale', 'Joues pleines'], farce: ['Tire la langue', 'Malicieux', 'Taquin', 'Coquin', 'Grimace', 'Clin d\'œil', 'Foufou'],
  ennui: ['S\'ennuie', 'Rêveur', 'Blasé', 'Nostalgique'], fatigue: ['Fatigué', 'Somnolent', 'Bâille', 'Très fatigué'], joie: ['Joyeux', 'Très joyeux', 'Enchanté', 'Victorieux'],
};
const S = { expr: 'Content', retour: 0, cligne: 0, prochainCligne: 2, regard: [0, 0], cibleRegard: [0, 0], vuDoigt: 0, parle: false, dort: false, pirouette: 0, ventreRond: 0, frG: 0, frD: 0, actif: performance.now() };
const cv = $('#pilou'), slime = new Slime(cv); slime.o = look;
function setExpr(e, ms = 0) { S.expr = parNom(e) ? e : hasard(FAMILLE[e] || FAMILLE.content); S.retour = ms ? performance.now() + ms : 0; }
const sauter = (f = 9) => slime.sauter(f * .38);
const pleinEcran = () => !!document.querySelector('.voile.vis');
let tPrec = performance.now(), tDessin = 0;
const repas = new Repas({ slime, S, setExpr, get SON() { return SON; }, fini(plat, gros, pet) {
  actif(); if (gros) { S.ventreRond = 1; setTimeout(() => S.ventreRond = 0, 8000); }
  parler(pet ? hasard(['Oups ! Celui-là, il est parti tout seul !', 'Prout ! Euh… c\'était pas moi, c\'était la chaise !', 'Hihi, pardon ! Ça sent le slime !']) : gros ? hasard(['Oh là là, j\'ai le ventre tout rond !', 'Alors là, c\'était un rot de champion ! Je n\'ai plus faim.']) : hasard([...plat.dit, 'Oups ! Pardon !', 'Burp ! Ça veut dire merci en langue slime !']), pet ? 'Mort de rire' : gros ? 'Nauséeux' : 'Se régale'); } });
function frame(now) {
  requestAnimationFrame(frame);
  // pendant qu'il réfléchit, l'image laisse de la place au cerveau
  const pas = pleinEcran() ? 120 : occupe && moteur ? 48 : 0; if (pas && now - tDessin < pas) return; tDessin = now;
  const ms = now - tPrec, dt = Math.min(.05, ms / 1000); tPrec = now; const t = now / 1000;
  if (S.retour && now > S.retour) { S.retour = 0; S.expr = S.dort ? 'Endormi' : 'Content'; }
  const f = { ...parNom(S.expr).v };
  if (S.parle && !S.dort) { const o = .03 + Math.abs(Math.sin(t * 11) * Math.sin(t * 7.3 + 1)) * .17; Object.assign(f, { o, h: Math.max(f.h, .25), c: Math.max(-.3, f.c * .8), w: Math.max(.13, Math.min(.22, f.w)), la: 0, mo: 0 }); }
  if (S.expr === 'Se régale' || S.expr === 'Joues pleines') f.gf += Math.sin(t * 13) * .35;
  if (now - S.vuDoigt > 1500 && Math.random() < dt * .5) S.cibleRegard = [(Math.random() - .5) * .5, (Math.random() - .5) * .3];
  for (const i of [0, 1]) S.regard[i] += (S.cibleRegard[i] - S.regard[i]) * Math.min(1, dt * 10);
  S.prochainCligne -= dt; if (S.prochainCligne < 0) { S.cligne = .2; S.prochainCligne = 2 + Math.random() * 4; }
  S.cligne = Math.max(0, S.cligne - dt); S.frG *= Math.pow(.05, dt); S.frD *= Math.pow(.05, dt); S.pirouette = Math.max(0, S.pirouette - dt * 1.3);
  const u = 1 - S.pirouette, E = { dort: S.dort, regard: S.regard, ferme: S.cligne > 0 ? Math.sin(S.cligne / .2 * Math.PI) : 0, rire: FAMILLE.rire.includes(S.expr), rond: S.ventreRond, nuit: S.nuit, rot: S.pirouette > 0 ? u * u * (3 - 2 * u) * 6.2832 : 0,
    frG: Math.sin(t * 32) * .3 * S.frG, frD: Math.sin(t * 32 + 1) * .3 * S.frD, f };
  repas.avancer(dt, f, E); slime.avancer(dt, E); slime.dessiner(E, pas || ms > 200 ? 0 : ms);
  repas.dessiner(dt); suivreSecousses(now); inactivite(now);
}

/* ───────────── Sons ───────────── */
const synth = window.speechSynthesis;
let AC = null, bruit = null, voixPrete = false;
function audio() {
  if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)();
    bruit = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (AC.state !== 'running') AC.resume();
  if (synth && !voixPrete) { voixPrete = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); }
  return AC;
}
function ton(f1, f2, dur, quand = 0, type = 'triangle', vol = .18) {
  const a = audio(), o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + quand;
  o.type = type; o.frequency.setValueAtTime(f1, t0); o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .015); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
  o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + .02);
}
function souffle(dur, freq, quand = 0, vol = .25, typeF = 'bandpass') {
  const a = audio(), s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t0 = a.currentTime + quand;
  s.buffer = bruit; f.type = typeF; f.frequency.value = freq; g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
  s.connect(f).connect(g).connect(a.destination); s.start(t0); s.stop(t0 + dur);
}
const SON = {
  rire() { for (let i = 0; i < 6; i++) ton(900 + i * 60 + Math.random() * 80, 650 + i * 40, .09, i * .1); },
  gazouille() { const n = 2 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) { const f = 700 + Math.random() * 700; ton(f, f * (Math.random() < .5 ? 1.4 : .7), .1, i * .11, 'sine', .14); } },
  eternue() { ton(500, 900, .35, 0, 'sine', .12); ton(600, 1000, .3, .4, 'sine', .12); souffle(.25, 3000, .8, .5, 'highpass'); ton(700, 300, .2, .8, 'square', .05); },
  croque(mou) { if (mou) { souffle(.13, 900, 0, .5); souffle(.1, 500, .08, .4, 'lowpass'); return; } for (let i = 0; i < 7; i++) souffle(.02 + Math.random() * .04, 1500 + Math.random() * 2600, i * .022 + Math.random() * .012, .75); souffle(.12, 700, 0, .5); },
  mache() { souffle(.09, 750 + Math.random() * 500, 0, .32); souffle(.07, 420, .06, .35, 'lowpass'); },
  gloups() { ton(330, 130, .13, 0, 'sine', .3); ton(150, 420, .12, .13, 'sine', .26); souffle(.08, 600, .1, .25, 'lowpass'); },
  miam() { ton(300, 390, .22, 0, 'triangle', .13); ton(390, 280, .4, .22, 'triangle', .13); },
  gargouille() { for (let i = 0; i < 9; i++) ton(110 + Math.random() * 130, 170 + Math.random() * 190, .08, i * .065 + Math.random() * .03, 'sine', .22); },
  // rot et pet : des battements irréguliers (gorge ou… l'autre bout) passés dans une cavité qui change de forme
  battements(dur, f0, f1, irreg, coupures, cav, vol) {
    const a = audio(), n = Math.ceil(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0); let ph = 0, per = 1, amp = 1, der = 0;
    for (let i = 0; i < n; i++) { const u = i / n, f = (f0 + (f1 - f0) * u) * per; ph += f / a.sampleRate; if (ph >= 1) { ph -= 1; per = 1 + (Math.random() - .5) * irreg; amp = Math.random() < coupures ? .15 : .7 + Math.random() * .3; } const imp = Math.exp(-ph * 7) * Math.sin(ph * 25) + .25 * (Math.random() * 2 - 1) * Math.exp(-ph * 4); der += (imp * amp - der) * .5; d[i] = der * Math.min(1, u * 25) * Math.min(1, (1 - u) * 6); }
    const s = a.createBufferSource(), g = a.createGain(), t0 = a.currentTime; s.buffer = buf; g.gain.value = vol; g.connect(a.destination);
    for (const [f, F, q, v] of cav) { const b = a.createBiquadFilter(), w = a.createGain(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t0); b.frequency.linearRampToValueAtTime(F, t0 + dur); w.gain.value = v; s.connect(b).connect(w).connect(g); }
    s.start(t0);
  },
  rot(dur) { this.battements(dur, 82, 58, .35, .05, [[420, 640, 3, 1.6], [900, 1250, 5, 1], [2300, 2100, 6, .35]], 1.5); },
  pet(dur) { const h = Math.random(); this.battements(dur, 95 + h * 70, 70 + h * 130, .5, .16, [[260, 330, 1.5, 1.6], [620, 800, 3, .9]], 1.5); },
  baille() { ton(500, 220, .9, 0, 'sine', .1); },
  splotch() { souffle(.16, 420, 0, .5, 'lowpass'); ton(260, 90, .16, 0, 'sine', .22); },
  etire() { ton(130, 260, .3, 0, 'sine', .12); souffle(.25, 300, 0, .2, 'lowpass'); },
  claque() { ton(380, 120, .2, 0, 'sine', .22); souffle(.1, 900, 0, .5, 'lowpass'); ton(160, 260, .18, .14, 'sine', .12); },
  boing() { ton(250, 700, .25, 0, 'sine', .15); },
  aie() { ton(900, 500, .2, 0, 'square', .06); },
  ronron: null,
  ronronne(on) {
    if (on && !this.ronron) { const a = audio(), s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
      s.buffer = bruit; s.loop = true; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0; lfo.frequency.value = 24; lg.gain.value = .22;
      lfo.connect(lg).connect(g.gain); s.connect(f).connect(g).connect(a.destination); s.start(); lfo.start(); this.ronron = { s, lfo, g }; }
    if (!on && this.ronron) { const r = this.ronron; this.ronron = null; try { r.s.stop(audio().currentTime + .2); r.lfo.stop(audio().currentTime + .2); } catch {} }
  },
};

/* ───────────── Voix ───────────── */
let voixFr = [];
function chargerVoix() {
  if (!synth) return; voixFr = synth.getVoices().filter(v => /^fr/i.test(v.lang));
  const sel = $('#pVoix'), choisie = L.get('voix', '');
  sel.innerHTML = voixFr.map(v => `<option value="${v.name}" ${v.name === choisie ? 'selected' : ''}>${v.name} (${v.lang})</option>`).join('') || '<option>Aucune voix française</option>';
}
if (synth) { chargerVoix(); synth.onvoiceschanged = chargerVoix; }
let tour = 0;
function dire(texte, emotion) {
  const moi_ = ++tour; // une phrase interrompue ne doit plus changer l'expression
  const propre = texte.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\*/g, '').trim();
  const dureeMuette = Math.min(6000, 600 + propre.length * 55);
  S.parle = true; if (emotion) setExpr(emotion); SON.gazouille();
  const fin = () => { if (moi_ !== tour) return; S.parle = false; if (emotion && !S.dort) setExpr(S.expr, 2500); };
  if (!L.get('parle', true) || !synth || !propre) { setTimeout(fin, dureeMuette); return; }
  synth.cancel();
  const u = new SpeechSynthesisUtterance(propre); u.lang = 'fr-FR';
  const v = voixFr.find(x => x.name === L.get('voix', '')) || voixFr[0]; if (v) u.voice = v;
  u.pitch = 1.9; u.rate = 1.05; u.onend = u.onerror = fin;
  setTimeout(() => { if (moi_ === tour) synth.speak(u); }, 350);
  setTimeout(() => { if (S.parle && !synth.speaking) fin(); }, dureeMuette + 4000);
}

/* ───────────── Bulles et petits effets ───────────── */
let minuteurBulle;
function bulle(txt, ms = 7000) { const b = $('#bulle'); b.textContent = txt; b.classList.add('vis'); clearTimeout(minuteurBulle); if (ms) minuteurBulle = setTimeout(() => b.classList.remove('vis'), ms); }
function moi(txt, ms = 4000) { const m = $('#moi'); m.textContent = txt; m.classList.toggle('vis', !!txt); if (ms) setTimeout(() => m.classList.remove('vis'), ms); }
function parler(txt, emotion, ms) { bulle(txt, ms || Math.max(5000, txt.length * 90)); dire(txt, emotion); }
function particule(emoji, x, y) {
  const d = document.createElement('div'); d.className = 'coeur'; d.textContent = emoji;
  d.style.left = x - 17 + 'px'; d.style.top = y - 17 + 'px'; d.style.setProperty('--dx', (Math.random() * 80 - 40) + 'px');
  document.body.appendChild(d); setTimeout(() => d.remove(), 1500);
}

/* ───────────── Toucher ───────────── */
function zone(x, y) {
  const v = slime.visY, a = Math.abs(x);
  if (Math.hypot(a - .36, y - v) < .25) return 'oeil';
  if (a < .1 && Math.abs(y - v + .12) < .13) return 'nez';
  if (a < .2 && Math.abs(y - v + .41) < .12) return 'bouche';
  if (y > v + .55 && a > .2 && look.tete) return x < 0 ? 'oreilleG' : 'oreilleD';
  if (y < .22) return 'pieds';
  if (a > .88 && y > .35 && y < .95) return 'bras';
  if (y < v - .5) return 'ventre';
  return 'tete';
}
let geste = null, cumulCaresse = 0, cumulChatouille = 0, dernierePhrase = 0;
function remarque(txt, emo) { const n = performance.now(); if (n - dernierePhrase > 6000 && !occupe && !attente && !atelierOuvert && !repas.occupe) { dernierePhrase = n; parler(txt, emo, 3500); } }
cv.addEventListener('pointerdown', e => {
  audio(); const [x, y] = slime.monde(e.clientX, e.clientY), z = zone(x, y); regarder(x, y);
  if (!slime.dessus(x, y) && !z.startsWith('oreille') && z !== 'bras') return;
  actif(); try { cv.setPointerCapture(e.pointerId); } catch {}
  geste = { z, x: e.clientX, y: e.clientY }; slime.appuyer(x, y); SON.splotch();
  if (reveilSiBesoin() || atelierOuvert) return;
  if (z === 'nez') { setExpr('Bâille', 800); SON.eternue(); setTimeout(() => { sauter(8); setExpr('Pouffe', 1500); remarque(hasard(['Atchoum ! Oups, il y a du slime partout !', 'Atchaaa ! Pardon !', 'Ça chatouille ! Atchoum !']), 'rire'); }, 800); }
  else if (z === 'oeil') { S.cligne = .2; SON.aie(); setExpr(x < 0 ? 'Mal réveillé' : 'Boudeur', 1800); remarque(hasard(['Hé ! Pas dans l\'œil !', 'Aïe, doucement mon œil !']), 'boude'); }
  else if (z === 'bouche') { setExpr(hasard(['Bisou', 'Tire la langue', 'Joues pleines']), 1600); SON.gazouille(); }
  else if (z.startsWith('oreille')) { S[z === 'oreilleG' ? 'frG' : 'frD'] = 1; SON.rire(); setExpr('Pouffe', 1200); }
  else if (z === 'pieds') { SON.rire(); setExpr('rire', 1500); sauter(7); remarque(hasard(['Hihi, tu marches dans ma flaque !', 'Splotch ! Ça chatouille en bas !']), 'rire'); }
  else if (z === 'bras') { setExpr('Très joyeux', 1600); SON.gazouille(); remarque(hasard(['Coucou !', 'Tope là !']), 'joie'); }
  else if (z === 'ventre') { cumulChatouille += 1; if (cumulChatouille >= 2) chatouille(); }
});
cv.addEventListener('pointermove', e => {
  if (!geste) return; const [x, y] = slime.monde(e.clientX, e.clientY); regarder(x, y);
  const dd = Math.hypot(e.clientX - geste.x, e.clientY - geste.y); geste.x = e.clientX; geste.y = e.clientY;
  if (slime.glisser(x, y)) { SON.ronronne(false); if (!geste.tire) { geste.tire = true; SON.etire(); setExpr(hasard(['Très surpris', 'Épaté', 'Paniqué', 'Foufou']), 60000); } return; }
  if (S.dort || atelierOuvert) return;
  if (geste.z === 'tete' || geste.z.startsWith('oreille')) {
    cumulCaresse += dd;
    if (cumulCaresse > 90) { if (S.expr !== 'Câlin') setExpr('Câlin'); S.retour = performance.now() + 1500; SON.ronronne(true); if (Math.random() < .08) particule('💙', e.clientX, e.clientY - 30); }
    if (cumulCaresse > 900) { cumulCaresse = 300; remarque(hasard(['Rrrrr… j\'adore les câlins.', 'Encore, encore !', 'Personne ne caresse aussi bien que toi.']), 'amour'); }
  } else if (geste.z === 'ventre') { cumulChatouille += dd / 60; if (cumulChatouille > 2) chatouille(); }
});
const finGeste = () => {
  if (!geste) return; const tire = geste.tire; geste = null; slime.relacher(); SON.ronronne(false); cumulCaresse = Math.min(cumulCaresse, 60); setTimeout(() => { cumulChatouille = 0; }, 900);
  if (tire) { SON.claque(); S.dort || setExpr(hasard(['Foufou', 'Mort de rire', 'Soulagé', 'Très joyeux']), 1800); remarque(hasard(['Boïng ! Je suis tout élastique !', 'Ouf, je me suis recollé !', 'Wouhou ! Encore !']), 'rire'); }
};
cv.addEventListener('pointerup', finGeste); cv.addEventListener('pointercancel', finGeste);
let derniereChatouille = 0;
function chatouille() {
  const n = performance.now(); if (n - derniereChatouille < 700) return; derniereChatouille = n; cumulChatouille = 0;
  SON.rire(); setExpr('rire', 1800); sauter(6);
  if (Math.random() < .35) remarque(hasard(['Ahahah ! Arrête, j\'en peux plus !', 'Hihihi ! Pas le ventre !', 'Ha ha ha ! Je suis super chatouilleux !']), 'rire');
}
function regarder(x, y) { S.vuDoigt = performance.now(); const l = (v, m) => Math.max(-m, Math.min(m, v)); S.cibleRegard = [l(x * .4, .5), l((y - slime.visY) * .4, .4)]; }

/* ───────────── Mouvements de l'appareil ───────────── */
// iOS donne l'accélération avec le signe opposé à la norme ; g pointe toujours vers le bas réel, dans le repère de l'écran
const demandeMvt = typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function';
const appleTactile = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const angleEcran = () => (((window.orientation ?? screen.orientation?.angle ?? 0) % 360) + 360) % 360;
const M = { etat: 'attente', g: null, t: 0, angle: angleEcran(), hors: 0, plat: 0, manuel: 0, secoue: 0, sens: 0, dernierSon: 0 };
function surMouvement(e) {
  const a = e.accelerationIncludingGravity; if (!a || a.x == null || !L.get('mouv', true)) return; M.etat = 'ok';
  const s = appleTactile ? 1 : -1, th = M.angle * Math.PI / 180, c = Math.cos(th), n = Math.sin(th), X = a.x * s, Y = a.y * s, x = c * X - n * Y, y = n * X + c * Y, z = a.z * s;
  const now = performance.now(), dt = Math.min(.1, (now - M.t) / 1000 || .016); M.t = now;
  if (!M.g) M.g = [x, y, z]; const k = Math.min(1, dt * 5), f = [x - M.g[0], y - M.g[1], z - M.g[2]]; M.g = M.g.map((v, i) => v + f[i] * k);
  if (pleinEcran() || document.hidden || now < M.gele) return;
  if (Math.hypot(...f) > 2.5) { slime.secouer(f[0], f[1], f[2], dt); if (Math.hypot(...f) > 9) { const s2 = Math.sign(f[0] || f[1]); if (s2 !== M.sens && now - M.dernierSon > 130 && AC) { M.sens = s2; M.dernierSon = now; SON.splotch(); } } }
  if (now < M.manuel) return;
  const [gx, gy] = M.g, l = Math.hypot(gx, gy);
  if (l > 4.5) { M.plat = 0; const vise = Math.atan2(gx, -gy), ec = Math.abs(Math.atan2(Math.sin(vise - slime.Q), Math.cos(vise - slime.Q))); M.hors = ec > 1.02 ? M.hors + dt : 0; if (M.hors > .18 && slime.energie < .5) { M.hors = 0; slime.viser(vise); } slime.pencher(gx / 9.8, gy / 9.8); }
  else { M.plat += dt; slime.pencher(gx / 9.8, gy / 9.8); if (M.plat > 2) slime.viser(0); }
}
function surRotation() {
  const n = angleEcran(); let d = n - M.angle; if (!d) return; M.angle = n; if (d > 180) d -= 360; if (d < -180) d += 360; const r = d * Math.PI / 180; if (!L.get('mouv', true)) return;
  if (M.g) { const c = Math.cos(r), s = Math.sin(r), [x, y, z] = M.g; M.g = [c * x - s * y, s * x + c * y, z]; }
  slime.tourner(r); M.gele = performance.now() + 350; if (M.etat !== 'ok') setTimeout(() => slime.viser(0), 200);
}
window.addEventListener('orientationchange', surRotation); screen.orientation?.addEventListener?.('change', surRotation); window.addEventListener('resize', surRotation);
// iOS n'accorde le capteur qu'après un toucher
let mvtDemande = false;
function activerMouvement() {
  if (mvtDemande || !L.get('mouv', true) || typeof DeviceMotionEvent === 'undefined') return; mvtDemande = true;
  if (!demandeMvt) return;
  DeviceMotionEvent.requestPermission().then(r => { M.etat = r === 'granted' ? 'ok' : 'refuse'; }).catch(() => { mvtDemande = false; });
}
window.addEventListener('devicemotion', surMouvement); document.addEventListener('click', activerMouvement, true);
slime.evenement = (quoi, v) => {
  const calme = !S.parle && !occupe;
  if (quoi === 'colle') { AC && SON.etire(); if (S.dort) reveilSiBesoin(); setExpr(hasard(['Paniqué', 'Anxieux', 'Très surpris']), 60000); actif(); }
  if (quoi === 'lache') { AC && SON.claque(); setExpr(hasard(['Terrifié', 'Stupéfait', 'Effrayé']), 60000); }
  if (quoi === 'plouf' && v > 2.2) { AC && SON.splotch(); setExpr(hasard(['Foufou', 'Grimace', 'Choqué']), 1100); if (navigator.vibrate) navigator.vibrate(30); setTimeout(() => { if (slime.phase || M.secoue) return; setExpr(hasard(['Soulagé', 'Mort de rire', 'Grognon']), 2500); if (calme) remarque(hasard(['Splotch ! Me voilà de nouveau à l\'endroit !', 'Ouf ! J\'étais collé !', 'Wouaaah, quelle glissade !', 'Hé ! Préviens avant de tourner !']), 'rire'); }, 1100); }
};
// réaction aux secousses, puis tête qui tourne
function suivreSecousses(now) {
  const e = slime.energie;
  if (e > .3) { if (!M.secoue) { M.secoue = e; if (S.dort) reveilSiBesoin(); actif(); } const fort = e > .8; M.secoue = Math.max(M.secoue, e); const v = fort ? ['Terrifié', 'Paniqué', 'Foufou'] : ['Très surpris', 'Anxieux', 'Grimace']; if (!v.includes(S.expr)) setExpr(hasard(v)); S.retour = now + 600; }
  else if (M.secoue && e < .08) { const fort = M.secoue > .85; M.secoue = 0; if (slime.phase) return; setExpr(fort ? 'Nauséeux' : 'Perdu', 3500); if (!S.parle && !occupe) remarque(fort ? hasard(['Ouh là… j\'ai le slime tout retourné.', 'Stop ! Je vois trente-six étoiles !']) : hasard(['Ouh, ça tourne !', 'Hihi, encore un tour de manège !', 'Je suis tout mélangé !']), fort ? 'Nauséeux' : 'Foufou'); }
}
function simulerSecousse() { audio(); const t0 = performance.now(), id = setInterval(() => { const t = performance.now() - t0; if (t > 1300) return clearInterval(id); const s = Math.sin(t / 45) * 26; slime.secouer(s, s * .4, 0, .03); if (Math.random() < .25) SON.splotch(); }, 30); }
function simulerChute() { audio(); if (slime.phase) return; M.manuel = performance.now() + 4200; slime.viser(slime.Q + Math.PI); setTimeout(() => slime.viser(slime.Q + Math.PI), 2700); }

/* ───────────── Sommeil et inactivité ───────────── */
function actif() { S.actif = performance.now(); }
function endormir(nuit = true) { S.dort = true; setExpr('Bâille'); setTimeout(() => S.dort && setExpr('Endormi'), 900); SON.baille(); if (nuit) { S.nuit = true; $('#app').classList.add('nuit'); } bulle('Bonne nuit… zzz', 2500); }
function reveilSiBesoin() {
  if (!S.dort) return false; S.dort = false; S.nuit = false; $('#app').classList.remove('nuit'); setExpr('surpris', 700); SON.baille();
  setTimeout(() => parler(hasard(['Ouaaah… j\'ai fait un rêve de gâteaux géants !', 'Hein ? Quoi ? Je dormais pas !', 'Bonjour toi ! J\'ai bien dormi.']), 'content'), 800);
  return true;
}
let derniereIdee = 0;
function inactivite(now) {
  if (S.dort || S.parle || occupe || attente || atelierOuvert || pleinEcran() || geste || slime.phase || M.secoue || repas.occupe) return;
  const calme = now - S.actif;
  if (calme > 180000) { endormir(false); return; }
  if (calme > 25000 && now - derniereIdee > 20000) { derniereIdee = now;
    const r = Math.random();
    if (r < .25 && poserQuestion()) return;
    if (r < .3 && Math.cos(slime.Q) < .5) { setExpr('Perplexe', 2500); return; }
    if (r < .4) { SON.baille(); setExpr('Bâille', 1300); }
    else if (r < .6) { setExpr('Attentif', 3500); parler(hasard(['Psst… tu es là ?', 'On joue ?', 'J\'ai un peu faim…', 'Tu veux une blague ?']), 'curieux', 3500); }
    else if (r < .75) { sauter(9); SON.boing(); setExpr('Joyeux', 1500); }
    else setExpr(hasard([...FAMILLE.ennui, ...FAMILLE.farce, ...FAMILLE.pense, 'Timide', 'Gourmand', 'Petit frisson', 'Très concentré', 'A une idée', 'Méfiant']), 2600);
  }
}

/* ───────────── Carnet de mémoire ───────────── */
let carnet = { ...carnetVide(), ...P.get('carnet', {}) };
const sauverCarnet = () => { P.set('carnet', carnet); afficherFaits(); };
const PRIVE = /\d{4,}|@|\brue\b|\bavenue\b|\bboulevard\b|mot de passe|code secret/i;
function noter(texte) {
  texte = texte.trim().replace(/[.!?…]+$/, ''); if (texte.length < 3 || texte.length > 70 || PRIVE.test(texte)) return false;
  if (carnet.faits.some(f => f.t.toLowerCase() === texte.toLowerCase())) return false;
  carnet.faits.push({ t: texte, d: new Date().toISOString().slice(0, 10) }); if (carnet.faits.length > 80) carnet.faits.shift();
  sauverCarnet(); particule('📒', ...slime.ecran(.9, slime.visY + .6)); return true;
}
function apprendre(msg) {
  const m = msg.replace(/\s+/g, ' ');
  let r;
  if ((r = m.match(/\bj'ai (\d{1,2}) ans\b/i)) && +r[1] > 1) { carnet.age = +r[1]; sauverCarnet(); }
  if ((r = m.match(/\b(?:je m'appelle|mon prénom (?:c'est|est)|moi c'est)\s+([A-ZÀ-Ýa-zà-ÿ-]{2,20})/i)) && !carnet.prenom) { carnet.prenom = r[1][0].toUpperCase() + r[1].slice(1); sauverCarnet(); majSalut(); }
  if ((r = m.match(/\bj(?:'|e )(?:aime|adore)(?: bien| trop| beaucoup| vraiment)?\s+(.{2,50}?)(?:[.!?,]|$| parce)/i)) && !/^(bien|pas)\b/i.test(r[1]) && !/^(te|toi)\b/i.test(r[1])) noter('aime ' + r[1]);
  if ((r = m.match(/\bje (?:déteste|n'aime pas|aime pas)\s+(.{2,50}?)(?:[.!?,]|$)/i))) noter("n'aime pas " + r[1]);
  if ((r = m.match(/\bmon (\w+) préféré (?:c'est|est)\s+(.{2,40}?)(?:[.!?,]|$)/i)) || (r = m.match(/\bma (\w+) préférée (?:c'est|est)\s+(.{2,40}?)(?:[.!?,]|$)/i))) noter(r[1] + ' préféré·e : ' + r[2]);
  if ((r = m.match(/\b(demain|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|ce soir|cet après-midi)\s*,?\s*j'ai\s+(.{2,45}?)(?:[.!?,]|$)/i))) noter(r[1] + ' : ' + r[2]);
  if ((r = m.match(/\bj'ai (?:eu|reçu|gagné)\s+(.{2,45}?)(?:[.!?,]|$)/i))) noter('a eu ' + r[1]);
  if ((r = m.match(/\bmon (?:copain|ami|meilleur ami|frère|chat|chien|cousin) (?:s'appelle|c'est)\s+([A-ZÀ-Ýa-zà-ÿ-]{2,20})/i))) noter(r[0]);
  if ((r = m.match(/\bma (?:copine|amie|meilleure amie|sœur|soeur|chatte|chienne|cousine) (?:s'appelle|c'est)\s+([A-ZÀ-Ýa-zà-ÿ-]{2,20})/i))) noter(r[0]);
  if (/\b(haha|hihi|mdr|ptdr|lol|trop drôle|trop marrant)\b|😂|🤣/i.test(m) && derniereReponse) noter('a ri à : « ' + derniereReponse.slice(0, 50) + ' »');
}
function afficherFaits() {
  $('#pFaits').innerHTML = carnet.faits.length ? carnet.faits.map((f, i) => `<div class="fait"><span>${f.t.replace(/</g, '&lt;')} <small class="note">${f.d}</small></span><button data-suppr="${i}">🗑</button></div>`).join('') : '<p class="note">Rien pour l\'instant.</p>';
}
$('#pFaits').addEventListener('click', e => { const i = e.target.dataset.suppr; if (i != null) { carnet.faits.splice(+i, 1); sauverCarnet(); } });
$('#pAjoutOk').onclick = () => { const v = $('#pAjout').value.trim(); if (v) { carnet.faits.push({ t: v, d: new Date().toISOString().slice(0, 10) }); $('#pAjout').value = ''; sauverCarnet(); } };
$('#pPrenomOk').onclick = () => { carnet.prenom = $('#pPrenom').value.trim(); carnet.age = Math.min(120, parseInt($('#pAge').value) || 0); sauverCarnet(); majSalut(); $('#pPrenomOk').textContent = '✓'; setTimeout(() => $('#pPrenomOk').textContent = 'OK', 1200); };
function majSalut() { $('#salut').textContent = carnet.prenom ? `${new Date().getHours() >= 18 ? '🌙' : '☀️'} ${carnet.prenom}` : '👋 Et toi ?'; }

/* ───────────── Faire connaissance ───────────── */
const TEINTES = { bleu: 0, turquoise: 1, vert: 3, menthe: 2, jaune: 4, orange: 5, rouge: 6, rose: 7, violet: 8, mauve: 8, marron: 9, blanc: 10, noir: 11 };
const QUESTIONS = [
  { k: 'prenom', q: () => `Coucou ! Moi c'est ${nom()}. Et toi, comment tu t'appelles ?` },
  { k: 'age', q: () => `Enchanté ${carnet.prenom || ''} ! Tu as quel âge ?` },
  { k: 'couleur', q: () => 'C\'est quoi, ta couleur préférée ?', puces: ['Bleu', 'Rose', 'Violet', 'Vert', 'Rouge', 'Jaune'] },
  { k: 'jeu', q: () => 'À quoi tu aimes jouer ?', note: 'aime jouer à : ' },
  { k: 'animal', q: () => 'Et ton animal préféré, c\'est lequel ?', note: 'animal préféré : ', puces: ['Le chat', 'Le chien', 'Le cheval', 'Le lapin'] },
  { k: 'rire', q: () => 'Qu\'est-ce qui te fait le plus rire ?', note: 'ce qui fait rire : ' },
  { k: 'manger', q: () => 'C\'est quoi, ton plat préféré ? Moi, c\'est les gâteaux !', note: 'plat préféré : ' },
  { k: 'musique', q: () => 'Tu écoutes quoi, comme musique ?', note: 'musique : ' },
  { k: 'aimepas', q: () => 'Et qu\'est-ce que tu n\'aimes pas du tout ?', note: 'n\'aime pas : ' },
  { k: 'reve', q: () => 'Si tu pouvais faire un truc incroyable, ce serait quoi ?', note: 'rêve de : ' },
];
let attente = null, resteQuestions = 0;
const suivante = () => QUESTIONS.find(q => !carnet.posees.includes(q.k) && !(q.k === 'prenom' && carnet.prenom) && !(q.k === 'age' && carnet.age));
function puces(liste) { const d = $('#puces'); d.innerHTML = ''; for (const t of liste || []) { const b = document.createElement('button'); b.textContent = t; b.onclick = () => recevoir(t); d.appendChild(b); } d.classList.toggle('vis', !!(liste && liste.length)); if (liste && liste.length) $('#moi').classList.remove('vis'); }
function poserQuestion(avant = '') {
  const q = suivante(); if (!q || atelierOuvert) return false; attente = q; parler((avant + ' ' + q.q()).trim(), 'curieux', 60000); puces([...(q.puces || []), 'Passer']); return true;
}
const NOMBRES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt'];
// renvoie la réaction, ou null si ce n'était pas une réponse à la question
function repondreQuestion(msg) {
  const q = attente; attente = null; puces();
  if (/\?\s*$/.test(msg) || msg.length > 90) return null;
  carnet.posees.push(q.k); sauverCarnet();
  if (/^\s*(passer|passe|non|rien|je (ne )?sais? pas|j'sais pas|chais pas|aucune? idée)\b/i.test(msg)) return hasard(['D\'accord, pas de souci !', 'Ça marche, on verra plus tard !']);
  const net = msg.replace(/’/g, '\'').replace(/[.!…]+$/, '').replace(/^\s*(euh+|ben|bah|alors)[\s,]+/i, '').replace(/^(moi,? )?(c'est|je m'appelle|mon prénom c'est|mon prénom est|j'aime bien|j'aime|j'adore|je joue à|je n'aime pas|j'aime pas|j'écoute|ce serait|ma couleur préférée,? (c'est|est)|mon \S+ préféré,? (c'est|est))\s+/i, '').replace(/^(jouer (à |aux? )?)/i, '').trim();
  if (q.k === 'prenom') { const p = net.replace(/^moi c'est\s+/i, '').match(/^[A-Za-zÀ-ÿ-]{2,20}/); if (!p) { carnet.posees.pop(); return 'Je n\'ai pas bien compris ton prénom. On réessaiera !'; } carnet.prenom = p[0][0].toUpperCase() + p[0].slice(1); sauverCarnet(); majSalut(); return ''; }
  if (q.k === 'age') { const mot = net.toLowerCase().replace(/^j'ai\s+/, '').replace(/\s*ans.*$/, '').trim(), n = parseInt(net.match(/\d+/)?.[0]) || NOMBRES.indexOf(mot); if (n > 1 && n < 120) { carnet.age = n; sauverCarnet(); return n < 14 ? `${n} ans ! C'est un super âge.` : `${n} ans ! Moi, je suis tout neuf.`; } return 'Oh, je n\'ai pas compris. Ce n\'est pas grave !'; }
  if (q.k === 'couleur') { const c = Object.keys(TEINTES).find(k => net.toLowerCase().includes(k)); noter('couleur préférée : ' + net.toLowerCase()); if (c) { look.c1 = TEINTES[c]; if (look.c2 === look.c1) look.c2 = (look.c1 + 3) % 10; P.set('look', look); sauter(9); return 'Regarde, je change de couleur pour toi !'; } return 'Jolie couleur !'; }
  noter(q.note + net);
  return { jeu: 'Trop bien ! Tu m\'apprendras ?', animal: 'Oh, j\'adore aussi !', rire: 'Hihi, je m\'en souviendrai !', manger: 'Miam, ça donne faim !', musique: 'J\'ai envie de danser !', aimepas: 'Beurk, moi non plus alors !', reve: 'Waouh, quelle idée géniale !' }[q.k];
}

/* ───────────── Changer de personne ───────────── */
function chargerProfil(id) {
  profils.actif = id; L.set('profils', profils); carnet = { ...carnetVide(), ...P.get('carnet', {}) }; histo = P.get('histo', []); look = { ...DEFAUT, nom: 'Pilou', ...P.get('look', {}) }; slime.o = look; attente = null; derniereReponse = ''; puces(); moi('', 1); majSalut();
}
$('#salut').onclick = () => {
  audio(); const d = $('#profils'); d.innerHTML = '';
  for (const id of profils.liste) { const c = L.get('carnet-' + id, {}), b = document.createElement('button'); b.className = 'gros' + (id === profils.actif ? '' : ' gris'); b.textContent = c.prenom || 'Sans prénom'; b.onclick = () => { fermer('#vProfils'); if (id === profils.actif) return; chargerProfil(id); sauter(9); accueillir(); }; d.appendChild(b); }
  $('#nouveauProfil').style.display = profils.liste.length < 6 ? '' : 'none'; ouvrir('#vProfils');
};
$('#nouveauProfil').onclick = () => { const id = 'p' + Date.now(); profils.liste.push(id); fermer('#vProfils'); chargerProfil(id); accueillir(); };
function accueillir() {
  resteQuestions = carnet.posees.length ? 0 : 4;
  if (!carnet.prenom && !carnet.posees.includes('prenom')) { poserQuestion(); return; }
  parler(hasard([`Coucou${carnet.prenom ? ' ' + carnet.prenom : ''} ! Je suis content de te voir !`, `Te revoilà${carnet.prenom ? ' ' + carnet.prenom : ''} ! On fait quoi ?`]), 'joie');
}

/* ───────────── Cerveau ───────────── */
const MODELES = [
  { id: 'gemma3-1b-it-q4f16_1-MLC', f32: null, nom: 'Normal', taille: 'environ 600 Mo', note: 'le plus naturel en français, conseillé' },
  { id: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC', f32: 'Qwen2.5-1.5B-Instruct-q4f32_1-MLC', nom: 'Grand', taille: 'environ 900 Mo', note: 'plus lent, gourmand en mémoire' },
];
// retiré : le modèle de 0,5 milliard répondait n'importe quoi en français
const ANCIENS = ['Qwen2.5-0.5B-Instruct-q4f16_1-MLC', 'Qwen2.5-0.5B-Instruct-q4f32_1-MLC'];
if (L.get('version', 1) < 2) { L.set('version', 2); }
let erreurCerveau = '', webllm = null, moteur = null, gpu = { ok: false, f16: false, msg: '' }, chargement = false, occupe = false, derniereReponse = '';
let histo = P.get('histo', []), dureeReponse = 0;
let etape = '';
const explication = () => /quota|storage|space/i.test(erreurCerveau) ? 'Il manque de la place sur l\'appareil.' : /memory|lost|destroyed|buffer/i.test(erreurCerveau) ? 'La mémoire est trop juste pour ce cerveau.' : /network|fetch|load failed|connection/i.test(erreurCerveau) ? 'La connexion a été coupée.' : 'Le chargement a échoué.';
function etat(t) { $('#etat').textContent = t; $('#etat').style.display = t ? '' : 'none'; }
async function testerGpu() {
  if (!navigator.gpu) { const v = (navigator.userAgent.match(/Version\/([\d.]+)/) || [])[1]; gpu.msg = 'Le cerveau ne peut pas fonctionner ici : il manque WebGPU.' + (appleTactile ? ` Il faut la version 26 du système, ou plus récente${v ? ` (Safari ${v} sur cet appareil)` : ''}. À vérifier dans Réglages > Général > Mise à jour logicielle.` : ''); return; }
  try { const a = await navigator.gpu.requestAdapter(); if (!a) { gpu.msg = 'Pas de puce graphique disponible (WebGPU).'; return; }
    gpu.ok = true; gpu.f16 = a.features.has('shader-f16'); gpu.msg = 'WebGPU disponible' + (gpu.f16 ? ' (rapide)' : ' (sans demi-précision)') + '.';
  } catch (e) { gpu.msg = 'WebGPU indisponible : ' + e.message; }
}
const parDefaut = () => MODELES[gpu.f16 ? 0 : 1];
function modeleChoisi() { const m = MODELES.find(x => x.id === L.get('modele', '') && (gpu.f16 || x.f32)) || parDefaut(); return { ...m, vrai: gpu.f16 || !m.f32 ? m.id : m.f32 }; }
async function lib() { if (!webllm) webllm = await import('./web-llm.js'); return webllm; }
async function dejaTelecharge() { try { return await (await lib()).hasModelInCache(modeleChoisi().vrai); } catch { return false; } }
async function chargerCerveau(prog) {
  if (moteur || chargement || !gpu.ok) return; chargement = true;
  const m = modeleChoisi(); if (!gpu.f16 && !m.f32) { chargement = false; etat('Ce cerveau demande une puce plus récente'); return; }
  etat('🧠 Pilou se réveille…'); L.set('chargementEnCours', true);
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  let ouvrier = null; etape = 'préparation';
  for (let essai = 1; !moteur; essai++) {
    try {
      const w = await lib(); ouvrier = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      moteur = await w.CreateWebWorkerMLCEngine(ouvrier, m.vrai, {
        initProgressCallback: r => { const pc = Math.round((r.progress || 0) * 100); etape = /fetch/i.test(r.text) ? `téléchargement, ${pc} %` : /load/i.test(r.text) ? `mise en mémoire, ${pc} %` : 'préparation'; L.set('etapeCerveau', etape); etat(`🧠 ${pc} %`); prog && prog(r, pc); },
      }, { context_window_size: 2048 });
      for (const x of ANCIENS) w.deleteModelAllInfoInCache(x).catch(() => {});
      etat('🧠 Pilou est réveillé'); L.set('cerveauOk', true); setTimeout(() => etat(''), 4000);
    } catch (e) {
      console.error(e); moteur = null; ouvrier?.terminate(); erreurCerveau = String(e?.message || e);
      // coupure de réseau : les morceaux déjà reçus sont gardés, on reprend
      if (essai < 4 && /network|fetch|load failed|connection|timed? ?out/i.test(erreurCerveau) && !/quota|memory/i.test(erreurCerveau)) { prog && prog({ text: `Connexion coupée, reprise (${essai} sur 3)…`, progress: 0 }, 0); await new Promise(r => setTimeout(r, 1500 * essai)); continue; }
      etat('🧠 Cerveau non chargé'); if (!pleinEcran()) bulle('Mon cerveau n\'a pas pu se charger. L\'explication est dans ⚙︎.', 9000); break;
    }
  }
  L.set('chargementEnCours', false); chargement = false;
}
function consigne() {
  const d = new Date(), qui = carnet.prenom || 'ton ami ou ton amie';
  const faits = carnet.faits.slice(-25).map(f => '- ' + f.t).join('\n');
  const age = carnet.age ? `, qui a ${carnet.age} ans` : '', petit = !carnet.age || carnet.age < 14;
  return `Tu es ${nom()}, une petite créature imaginaire en slime ${MATIERES[look.matiere].toLowerCase()}, couleur ${COULEURS[look.c1][0].toLowerCase()}, toute douce et élastique. Tu es un compagnon virtuel, pas un humain. Tu es gentil, drôle et gourmand : tu adores les gâteaux.
Tu parles avec ${qui}${age}. Tu le tutoies.${petit ? ' Utilise des mots simples, adaptés à un enfant.' : ''}
Réponds en français correct, en une ou deux phrases courtes, sans emoji. Réponds d'abord à ce qu'on te dit. Si tu ne sais pas, dis simplement que tu ne sais pas.
Nous sommes le ${d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}, il est ${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}.
${faits ? `Ce que tu sais sur ${qui} :\n${faits}` : ''}`;
}
async function penser(msg) {
  const sys = consigne(), modele = modeleChoisi().id;
  let messages = [...histo.slice(-8), { role: 'user', content: msg }];
  if (/^gemma/i.test(modele)) { messages[0] = { ...messages[0], content: sys + '\n\n' + messages[0].content }; if (messages[0].role !== 'user') messages.unshift({ role: 'user', content: sys }); }
  else messages.unshift({ role: 'system', content: sys });
  // gemma veut une alternance stricte user/assistant
  messages = messages.filter((m, i, a) => !(i > 0 && m.role === a[i - 1].role && m.role !== 'system'));
  let txt = '';
  const flux = await moteur.chat.completions.create({ messages, stream: true, max_tokens: 90, temperature: .6, top_p: .9, presence_penalty: .4 });
  for await (const c of flux) { txt += c.choices[0]?.delta?.content || ''; if (txt) bulle(txt, 0); }
  txt = txt.replace(/^\s*[\wÀ-ÿ]{2,15}\s*:\s*/i, '').trim();
  const phrases = txt.match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g) || [txt];
  return phrases.slice(0, 3).join(' ').trim() || 'Hihi, je ne sais pas quoi dire !';
}
// du plus précis au plus général : la première règle qui correspond donne l'expression
const REGLES = [
  [/mort de rire|ptdr|🤣|😂|ahah/i, 'Mort de rire'], [/\b(haha|hihi|mdr|rigol|rire|marrant)/i, 'rire'], [/blague|farce|bêtise|coquin|malin/i, 'farce'], [/chut|secret/i, 'Malicieux'], [/clin d'œil/i, 'Clin d\'œil'],
  [/fou(fou)?\b|n'importe quoi|délire/i, 'Foufou'], [/bisou/i, ['Bisou', 'Bisou en clin d\'œil']], [/câlin|calin/i, 'Câlin'], [/je t'aime|amoureu|❤|💙/i, 'Amoureux'], [/merci/i, 'Reconnaissant'], [/mignon|bébé|chaton|chiot/i, ['Attendri', 'Yeux doux']], [/timide|gên/i, ['Timide', 'Gêné']], [/touché|ému/i, 'Ému'],
  [/pleur|larme|😭/i, ['En larmes', 'Au bord des larmes']], [/seule?\b|manque/i, ['Seul', 'Nostalgique']], [/désolé|pardon|excuse/i, 'Désolé'], [/déçu|dommage|raté|perdu le match/i, ['Déçu', 'Abattu']], [/triste|malheureu|😢/i, ['Triste', 'Très triste', 'Peiné']], [/souvenir|avant, quand/i, 'Nostalgique'],
  [/furieu|rage/i, 'Furieux'], [/injuste|scandale/i, 'Révolté'], [/jalou/i, 'Jaloux'], [/colère|énerv|fâch/i, ['Très fâché', 'Fâché']], [/méchant|nul\b|bête\b|tais-toi|idiot|moche/i, ['Boudeur', 'Vexé', 'Grognon']], [/interdit|arrête|règle/i, 'Sévère'], [/embêt|agaç|encore ça/i, 'Agacé'],
  [/fantôme|monstre|cauchemar/i, ['Terrifié', 'Claque des dents']], [/peur|effray|😱/i, ['Effrayé', 'Paniqué', 'Se cache']], [/orage|araignée|noir complet/i, ['Se cache', 'Petit frisson']], [/contrôle|dictée|interro|stress|examen/i, ['Nerveux', 'Anxieux']], [/inquiet|souci|problème/i, 'Inquiet'], [/bizarre|louche|piège/i, 'Méfiant'],
  [/froid|neige|glace|hiver/i, 'J\'ai froid'], [/chaud|canicule|soleil/i, 'J\'ai trop chaud'], [/piment|piquant|épicé/i, 'C\'est piquant !'], [/citron|acide/i, 'C\'est acide !'], [/beurk|dégoût|épinard|caca|\bpet\b|pets\b|pue\b/i, 'Dégoûté'], [/malade|vomi|nausée|mal au ventre/i, 'Nauséeux'], [/j'ai faim|affamé/i, 'Affamé'], [/miam|délicieu|régal/i, ['Se régale', 'Joues pleines']], [/gâteau|gateau|chocolat|bonbon|manger|pizza|crêpe/i, 'Gourmand'],
  [/ronfl/i, 'Ronfle'], [/dormir|dodo|sommeil/i, ['Somnolent', 'Bâille']], [/réveil|matin/i, 'Mal réveillé'], [/fatigu|épuisé/i, ['Fatigué', 'Très fatigué']], [/ennui|ennuie/i, 'S\'ennuie'], [/bof|mouais|pas grave/i, ['Blasé', 'Perplexe']], [/calme|repos|tranquille|vacances/i, ['Détendu', 'Serein']], [/ouf|enfin fini/i, 'Soulagé'],
  [/choqu|horrible/i, 'Choqué'], [/pas vrai|sérieux \?|impossible/i, 'Incrédule'], [/magique|merveill|magnifique|étoile/i, ['Émerveillé', 'Enchanté']], [/waouh|wow|incroyable|oh là là|dingue/i, ['Épaté', 'Stupéfait', 'Bouche bée', 'Très surpris']], [/surprise|cadeau|noël|anniversaire/i, ['Surpris', 'Enchanté']],
  [/gagné|victoire|bravo|champion/i, 'Victorieux'], [/fier|réussi/i, 'Fier'], [/j'ai compris|ah oui/i, 'A compris'], [/idée|invent/i, 'A une idée'], [/rêve|imagine/i, 'Rêveur'], [/je ne sais pas|je sais pas|aucune idée/i, ['Perdu', 'Perplexe']], [/calcul|devoir|math|exercice/i, ['Concentré', 'Très concentré']], [/peut-être|pas sûr/i, 'Doute'],
  [/génial|super|trop bien|adore|content|joie/i, ['Joyeux', 'Très joyeux', 'Radieux']], [/copain|copine|ami\b|amie\b/i, ['Souriant', 'Attendri']], [/\?\s*$/, ['Curieux', 'Attentif', 'Intrigué']],
];
function emotionDe(t) { for (const [re, e] of REGLES) if (re.test(t)) return Array.isArray(e) ? hasard(e) : e; return hasard(FAMILLE.content); }

/* Pilou simple : sans cerveau (pas de WebGPU, ou pas encore téléchargé) */
const BLAGUES = [
  ['Pourquoi les poissons vivent-ils dans l\'eau salée ?', 'Parce que dans l\'eau poivrée, ils éternuent !'],
  ['Que dit un escargot quand il croise une limace ?', 'Oh, un nudiste !'],
  ['Quel est le comble pour un électricien ?', 'De ne pas être au courant !'],
  ['Pourquoi le livre de maths est-il triste ?', 'Parce qu\'il a trop de problèmes !'],
  ['Qu\'est-ce qui est jaune et qui attend ?', 'Jonathan !'],
  ['Comment appelle-t-on un chat tombé dans un pot de peinture le jour de Noël ?', 'Un chat-peint de Noël !'],
  ['Que fait une fraise sur un cheval ?', 'Tagada, tagada !'],
  ['Pourquoi les plongeurs plongent-ils toujours en arrière ?', 'Parce que sinon, ils tombent dans le bateau !'],
  ['Quel est le fruit préféré des profs ?', 'Les dattes… pour les contrôles !'],
  ['Qu\'est-ce qu\'un yaourt dans la forêt ?', 'Un yaourt nature !'],
  ['Comment appelle-t-on un boomerang qui ne revient pas ?', 'Un bout de bois !'],
  ['Que dit un slime qui tombe dans l\'escalier ?', 'Splotch, splotch, splotch !'],
];
const DEVINETTES = [
  ['Je suis plein de trous mais je retiens l\'eau. Qui suis-je ?', 'Une éponge !'],
  ['Plus j\'ai de gardiens, moins je suis gardé. Qui suis-je ?', 'Un secret !'],
  ['Qu\'est-ce qui monte mais ne descend jamais ?', 'Ton âge !'],
  ['J\'ai des aiguilles mais je ne couds pas. Qui suis-je ?', 'Une horloge !'],
  ['Qu\'est-ce qui a des dents mais ne mange jamais ?', 'Un peigne !'],
];
function reponseSimple(msg) {
  const m = msg.toLowerCase(), qui = carnet.prenom ? ' ' + carnet.prenom : '';
  if (/\b(salut|bonjour|coucou|hello|bonsoir)\b/.test(m)) return hasard([`Coucou${qui} ! Je suis trop content de te voir !`, `Salut${qui} ! On fait quoi aujourd'hui ?`]);
  if (/ça va|comment tu vas|tu vas bien/.test(m)) return hasard(['Je vais super bien, surtout quand on me caresse la tête ! Et toi ?', 'Très bien ! Un peu faim, mais très bien.']);
  if (/blague|rigol|drôle/.test(m)) { const b = hasard(BLAGUES); return b[0] + ' … ' + b[1]; }
  if (/qui es-tu|t'es qui|tu es qui|c'est quoi ton nom|comment tu t'appelles/.test(m)) return `Je suis ${nom()}, un petit compagnon virtuel en slime !`;
  if (/quel âge (j'ai|ai-je)|mon âge/.test(m) && carnet.age) return `Tu as ${carnet.age} ans !`;
  if (/faim|manger|gâteau|gateau/.test(m)) return 'Miam ! Tu peux me donner un gâteau avec le bouton en bas !';
  if (/triste|pleur|peur/.test(m)) return 'Oh… je te fais un gros câlin. Tu peux aussi en parler à papa ou maman, ils sont là pour toi.';
  if (/je t'aime|je t'adore/.test(m)) return 'Moi aussi je t\'aime fort fort fort !';
  if (carnet.faits.length && Math.random() < .5) { const f = hasard(carnet.faits).t; if (/^aime /.test(f)) return `Tu m'avais dit que tu ${f.replace(/^aime /, 'aimes ')}. Raconte-moi encore !`; }
  return hasard(['Hihi, raconte-moi encore !', 'Ah oui ? Et après ?', 'Waouh ! Je n\'y connais rien, mais c\'est passionnant !', 'Mmh… ça me fait des bulles partout, continue !']);
}

// Là où un petit modèle se trompe trop (dire qu'il est humain, les souvenirs, les calculs, les blagues), la réponse est calculée.
function reponseSure(msg) {
  const m = msg.toLowerCase().replace(/’/g, "'");
  if (/(es|est)[- ](tu|ce que tu es) .*(humain|vrai|vivant|robot|une personne)|(tu es|t'es) .*(humain|vrai|vivant|robot|une personne).*\?/.test(m)) return 'Non, je ne suis pas un humain. Je suis ' + nom() + ', un compagnon virtuel tout gluant et tout doux !';
  if (/(tu te souviens|tu te rappelles|tu sais quoi|que sais[- ]tu|qu'est[- ]ce que tu sais).*(moi|j'aime|je)\b/.test(m)) {
    const f = carnet.faits.slice(-3).map(x => x.t);
    return f.length ? `Bien sûr${carnet.prenom ? ' ' + carnet.prenom : ''} ! Dans mon carnet, j'ai noté : ${f.join(', ')}.` : 'Pas encore grand-chose ! Dis-moi ce que tu adores, et je le noterai dans mon carnet.';
  }
  if (/comment je m'appelle|mon prénom \?|c'est quoi mon prénom/.test(m)) return carnet.prenom ? `Tu t'appelles ${carnet.prenom}, bien sûr !` : 'Tu ne me l\'as pas encore dit !';
  const c = m.match(/(\d{1,6})\s*(fois|x|×|\*|plus|\+|moins|-)\s*(\d{1,6})/);
  if (c) { const a = +c[1], b = +c[3], v = /fois|x|×|\*/.test(c[2]) ? a * b : /plus|\+/.test(c[2]) ? a + b : a - b; return `J'ai compté sur mes oreilles : ça fait ${v} !`; }
  if (/\bblague/.test(m)) { const b = hasard(BLAGUES); return b[0] + ' … ' + b[1]; }
  if (/je (suis|me sens).*(triste|seule?\b|malheureu)|j'ai (très )?peur/.test(m)) return 'Oh… je te fais un gros câlin. Tu peux me raconter, et en parler aussi à papa ou maman.';
  return null;
}
const GRAVE = /suicid|\bmourir\b|envie de mort|me tuer|(me|m') ?(faire|fais|fait) (du |vraiment )?mal|me (frappe|tape|harc[eè]le|menace)|harc[eè]l|me touche|j'ai mal\b/i;
async function recevoir(msg) {
  repas.annuler();
  msg = msg.trim(); if (!msg || occupe) return;
  audio(); reveilSiBesoin(); actif(); moi(msg); const grave = GRAVE.test(msg);
  if (attente && !grave) {
    const q = attente.k, rep = repondreQuestion(msg);
    if (rep != null) { resteQuestions--; if (resteQuestions > 0 && poserQuestion(rep)) return; parler(resteQuestions === 0 ? (rep + ' Voilà, on se connaît un peu mieux ! Tu peux me parler, me toucher, ou me transformer avec 🎨.').trim() : rep || `Enchanté ${carnet.prenom} !`, q === 'rire' ? 'rire' : 'joie'); return; }
  }
  attente = null; puces(); if (!grave) apprendre(msg);
  setExpr(grave ? 'Inquiet' : 'pense', 90000); occupe = true;
  let rep, modele = false; const t0 = performance.now();
  try {
    if (grave) rep = 'Ça, c\'est important. Va tout de suite en parler à papa, à maman ou à un adulte en qui tu as confiance. Moi, je reste à côté de toi.';
    else if ((rep = reponseSure(msg))) await new Promise(r => setTimeout(r, 400));
    else if (moteur) { bulle('…', 0); rep = await penser(msg); modele = true; dureeReponse = (performance.now() - t0) / 1000; }
    else { await new Promise(r => setTimeout(r, 500)); rep = reponseSimple(msg); }
  } catch (e) { console.error(e); rep = 'Oups, mon cerveau a fait un nœud. Tu peux répéter ?'; }
  occupe = false; tPrec = performance.now(); derniereReponse = rep;
  if (!grave) { histo.push({ role: 'user', content: msg }, { role: 'assistant', content: rep }); histo = histo.slice(-12); P.set('histo', histo);
    if (modele && L.get('journal', false)) { const j = P.get('journal', []); j.push([msg, rep]); P.set('journal', j.slice(-600)); } }
  const emo = grave ? 'Inquiet' : /\bblague/i.test(msg) ? 'farce' : emotionDe(rep); parler(rep, emo);
}

/* ───────────── Boutons ───────────── */
$('#bEcrire').onclick = () => { audio(); $('#saisie').classList.add('vis'); $('#champ').focus(); };
const envoyer = () => { const v = $('#champ').value; $('#champ').value = ''; $('#saisie').classList.remove('vis'); $('#champ').blur(); recevoir(v); };
$('#envoyer').onclick = envoyer; $('#champ').addEventListener('keydown', e => { if (e.key === 'Enter') envoyer(); });
$('#champ').addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== $('#champ')) $('#saisie').classList.remove('vis'); }, 200));

let repasPris = [];
$('#bGateau').onclick = () => {
  audio(); const dormait = S.dort; reveilSiBesoin(); actif(); if (occupe || slime.phase) return;
  const now = Date.now(), b = $('#bGateau').getBoundingClientRect(); repasPris = repasPris.filter(t => now - t < 150000);
  const servir = () => { if (repas.servir([b.left + b.width / 2, b.top], repasPris.length >= 4)) repasPris.push(now); };
  if (dormait) setTimeout(servir, 3800); else servir();
};
let devinetteEnCours = null;
$('#bJouer').onclick = () => {
  repas.annuler();
  audio(); reveilSiBesoin(); actif(); if (occupe) return;
  if (devinetteEnCours) { const r = devinetteEnCours; devinetteEnCours = null; parler(r, 'rire'); SON.rire(); return; }
  const r = Math.random();
  if (r < .45) { const b = hasard(BLAGUES); parler(b[0], 'curieux'); setTimeout(() => { parler(b[1], 'rire'); SON.rire(); derniereReponse = b[1]; }, 4500); }
  else if (r < .75) { const d = hasard(DEVINETTES); devinetteEnCours = d[1]; parler(d[0] + ' Réfléchis, et appuie encore sur 🎲 pour la réponse !', 'curieux', 12000); }
  else { S.pirouette = 1; SON.boing(); setTimeout(() => { sauter(10); parler(hasard(['Tadaaa ! Une pirouette !', 'Tu as vu ma pirouette ?']), 'rire'); }, 750); }
};
$('#bDodo').onclick = () => { audio(); actif(); if (!reveilSiBesoin()) endormir(true); };

/* Micro : dictée du navigateur (peut demander internet selon l'appareil) */
const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
let reco = null;
$('#micro').onclick = () => {
  audio(); actif();
  if (!Reco) { bulle('Je ne peux pas encore t\'entendre sur cet appareil. Écris-moi avec ⌨️ !', 5000); return; }
  if (reco) { reco.stop(); return; }
  if (synth) synth.cancel();
  reco = new Reco(); reco.lang = 'fr-FR'; reco.interimResults = true; reco.continuous = false;
  let final = '';
  reco.onresult = e => { let t = ''; for (const r of e.results) t += r[0].transcript; moi('🎤 ' + t, 0); if (e.results[e.results.length - 1].isFinal) final = t; };
  reco.onerror = e => { if (e.error !== 'aborted' && e.error !== 'no-speech') bulle('Le micro ne marche pas (' + e.error + '). Écris-moi avec ⌨️ !', 5000); };
  reco.onend = () => { $('#micro').classList.remove('ecoute'); reco = null; if (final) recevoir(final); else moi(''); };
  $('#micro').classList.add('ecoute'); setExpr('curieux', 8000); S.frG = S.frD = .6;
  try { reco.start(); } catch (e) { reco = null; $('#micro').classList.remove('ecoute'); }
};

/* ───────────── Coin des parents ───────────── */
const ouvrir = id => $(id).classList.add('vis'), fermer = id => $(id).classList.remove('vis');
document.querySelectorAll('[data-ferme]').forEach(b => b.onclick = () => b.closest('.voile').classList.remove('vis'));
let calc = 0;
$('#parents').onclick = () => { const a = 6 + (Math.random() * 4 | 0), b = 6 + (Math.random() * 4 | 0); calc = a * b; $('#calcQ').textContent = `Combien font ${a} × ${b} ?`; $('#calcR').value = ''; ouvrir('#vCalcul'); setTimeout(() => $('#calcR').focus(), 100); };
$('#calcOk').onclick = () => { if (+$('#calcR').value === calc) { fermer('#vCalcul'); ouvrirParents(); } else $('#calcR').value = ''; };
function ouvrirParents() {
  $('#pPrenom').value = carnet.prenom; $('#pAge').value = carnet.age || ''; $('#pJournal').checked = L.get('journal', false); $('#pQui').textContent = carnet.prenom ? `Profil de ${carnet.prenom}` : 'Profil sans prénom';
  $('#pPerf').textContent = `Image : ${slime.moy ? Math.round(1000 / slime.moy) : '?'} par seconde, finesse ${Math.round(slime.echelle * 100)} %.` + (dureeReponse ? ` Dernière réponse du cerveau : ${dureeReponse.toFixed(1)} s.` : ''); afficherFaits(); $('#pParle').checked = L.get('parle', true); $('#pMouv').checked = L.get('mouv', true); $('#pMouvEtat').textContent = { ok: 'Capteur actif.', refuse: 'Capteur refusé. Fermez l\'onglet Safari, rouvrez la page et choisissez Autoriser.', attente: 'Capteur pas encore détecté.' }[M.etat]; chargerVoix();
  $('#pGpu').textContent = gpu.msg + (erreurCerveau && !moteur ? ` ${explication()} Pendant : ${etape}. Détail : ${erreurCerveau.slice(0, 220)}.` : '') + (moteur ? ' Cerveau chargé.' : '');
  const actuel = modeleChoisi().id;
  $('#pModeles').innerHTML = MODELES.map(m => `<button class="choix ${m.id === actuel ? 'on' : ''}" data-m="${m.id}" ${!gpu.f16 && !m.f32 ? 'disabled style="opacity:.4"' : ''}><b>${m.nom}</b> · ${m.taille}<br><small class="note">${m.note}</small></button>`).join('');
  ouvrir('#vParents');
}
$('#pModeles').addEventListener('click', async e => {
  const b = e.target.closest('[data-m]'); if (!b || b.disabled) return;
  if (b.dataset.m === modeleChoisi().id && moteur) return;
  L.set('modele', b.dataset.m); ouvrirParents();
  if (moteur) { try { await moteur.unload(); } catch {} moteur = null; }
  fermer('#vParents'); accueil(true);
});
$('#pSupprCerveau').onclick = async () => {
  try { if (moteur) { await moteur.unload(); moteur = null; } const w = await lib(); for (const x of ANCIENS) await w.deleteModelAllInfoInCache(x).catch(() => {}); for (const m of MODELES) { await w.deleteModelAllInfoInCache(m.id).catch(() => {}); if (m.f32) await w.deleteModelAllInfoInCache(m.f32).catch(() => {}); } } catch {}
  L.set('cerveauOk', false); $('#pGpu').textContent = 'Cerveau effacé. Pilou est en mode simple.'; etat('Mode simple');
};
$('#pVoix').onchange = e => L.set('voix', e.target.value);
$('#pParle').onchange = e => L.set('parle', e.target.checked);
$('#pMouv').onchange = e => { L.set('mouv', e.target.checked); if (e.target.checked) activerMouvement(); else { slime.incl = 0; slime.viser(0); } };
$('#pTestVoix').onclick = () => { audio(); L.set('voix', $('#pVoix').value); const p = L.get('parle', true); L.set('parle', true); dire(`Coucou ! C'est moi, ${nom()} !`, 'joie'); L.set('parle', p); };
$('#pOubli').onclick = () => { histo = []; P.set('histo', []); P.set('journal', []); $('#pOubli').textContent = 'Conversations oubliées ✓'; setTimeout(() => $('#pOubli').textContent = 'Oublier les conversations', 2000); };

$('#pJournal').onchange = e => { L.set('journal', e.target.checked); if (!e.target.checked) for (const id of profils.liste) L.set('journal-' + id, []); };
$('#pExport').onclick = async () => {
  const j = P.get('journal', []), base = 'pilou-' + (carnet.prenom || 'profil').toLowerCase().normalize('NFD').replace(/[^a-z]/g, '') + '-' + new Date().toISOString().slice(0, 10);
  const f = [new File([JSON.stringify({ carnet, look }, null, 2)], base + '-carnet.json', { type: 'application/json' })];
  // une ligne par échange, au format attendu par mlx-lm ; à relire et corriger avant d'entraîner
  if (j.length) f.push(new File([j.map(([u, a]) => JSON.stringify({ messages: [{ role: 'user', content: u }, { role: 'assistant', content: a }] })).join('\n') + '\n'], base + '-dialogues.jsonl', { type: 'text/plain' }));
  try { if (navigator.canShare && navigator.canShare({ files: f })) { await navigator.share({ files: f }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  for (const x of f) { const a = document.createElement('a'); a.href = URL.createObjectURL(x); a.download = x.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); await new Promise(r => setTimeout(r, 400)); }
};
let supprSur = 0;
$('#pSupprProfil').onclick = () => {
  if (Date.now() - supprSur > 4000) { supprSur = Date.now(); $('#pSupprProfil').textContent = 'Appuyer encore pour tout effacer'; setTimeout(() => $('#pSupprProfil').textContent = 'Supprimer ce profil', 4000); return; }
  const id = profils.actif; for (const k of ['carnet', 'histo', 'look', 'journal']) localStorage.removeItem(`pilou-${k}-${id}`);
  profils.liste = profils.liste.filter(x => x !== id); if (!profils.liste.length) profils.liste = ['p' + Date.now()]; supprSur = 0; fermer('#vParents'); chargerProfil(profils.liste[0]); accueillir();
};

/* ───────────── Atelier ───────────── */
let atelierOuvert = false, avantAtelier = null, onglet = 'Couleurs', famille = 0;
const vignette = n => `<i class="vg" style="background-position:${n % 5 * 25}% ${(n / 5 | 0) * 100 / 3}%"></i>`;
const CHOIX = { 'Matière': ['matiere', MATIERES, 0], 'Dedans': ['dedans', DEDANS, 5], 'Forme': ['forme', FORMES, 11], 'Tête': ['tete', TETES, 15] };
function peindreAtelier() {
  $('#onglets').innerHTML = ['Couleurs', ...Object.keys(CHOIX), 'Yeux', 'Humeurs', 'Nom'].map(o => `<button class="${o === onglet ? 'on' : ''}">${o}</button>`).join('');
  const rond = (c, on, k, i) => `<button class="rond ${on ? 'on' : ''}" data-k="${k}" data-i="${i}" aria-label="${c[0]}" style="--c:${c[1]}"></button>`, z = $('#zone');
  if (onglet === 'Couleurs') z.innerHTML = `<h3>Couleur principale</h3><div class="ronds">${COULEURS.map((c, i) => rond(c, look.c1 === i, 'c1', i)).join('')}</div><h3>Deuxième couleur</h3><div class="ronds">${COULEURS.map((c, i) => rond(c, look.c2 === i, 'c2', i)).join('')}</div>`;
  else if (onglet === 'Yeux') z.innerHTML = `<div class="ronds">${YEUX.map((c, i) => rond(c, look.yeux === i, 'yeux', i)).join('')}</div><h3>Taille</h3><div class="tuiles">${[['Petits', .85], ['Moyens', 1], ['Grands', 1.13]].map(([n, v]) => `<button class="mot ${look.taille === v ? 'on' : ''}" data-k="taille" data-i="${v}">${n}</button>`).join('')}</div>`;
  else if (onglet === 'Humeurs') z.innerHTML = `<div class="tuiles deux"><button class="mot bouge" data-m="s">Secouer</button><button class="mot bouge" data-m="r">Renverser</button></div><h3>Émotions</h3><div class="tuiles">${FAMILLES.map((f, i) => `<button class="mot ${i === famille ? 'on' : ''}" data-f="${i}">${f}</button>`).join('')}</div><h3>${FAMILLES[famille]}</h3><div class="tuiles">${EXPRESSIONS.filter(e => e.famille === FAMILLES[famille]).map(e => `<button class="mot" data-e="${EXPRESSIONS.indexOf(e)}">${e.nom}</button>`).join('')}</div>`;
  else if (onglet === 'Nom') z.innerHTML = '<h3>Comment s\'appelle ton slime ?</h3><div class="ligne"><input id="aNom" maxlength="15" autocomplete="off"><button id="aNomOk">OK</button></div>';
  else { const [k, noms, d] = CHOIX[onglet]; z.innerHTML = `<div class="tuiles">${noms.map((n, i) => `<button class="tuile ${look[k] === i ? 'on' : ''}" data-k="${k}" data-i="${i}">${vignette(d + i)}${n}</button>`).join('')}</div>`; }
  if (onglet === 'Nom') { $('#aNom').value = nom(); $('#aNomOk').onclick = () => { look.nom = $('#aNom').value.replace(/[^\p{L}\p{N} '-]/gu, '').trim() || 'Pilou'; P.set('look', look); $('#aNom').blur(); parler(`Je m'appelle ${nom()} ! J'adore !`, 'joie'); }; }
}
$('#onglets').onclick = e => { if (e.target.tagName !== 'BUTTON') return; onglet = e.target.textContent; peindreAtelier(); $('#zone').scrollTop = 0; };
$('#zone').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.m) { d.m === 's' ? simulerSecousse() : simulerChute(); return; }
  if (d.f) { famille = +d.f; peindreAtelier(); return; }
  if (d.e) { S.dort = false; setExpr(EXPRESSIONS[+d.e].nom, 8000); slime.onde = .6; return; }
  if (d.k) { look[d.k] = +d.i; P.set('look', look); SON.splotch(); slime.sy.v -= 2; slime.onde = 1; if (d.k !== 'taille' && d.k !== 'yeux') setExpr(hasard(['Joyeux', 'Épaté', 'Enchanté', 'Fier']), 1500); const y = $('#zone').scrollTop; peindreAtelier(); $('#zone').scrollTop = y; }
};
function atelier(o) { atelierOuvert = o; $('#app').classList.toggle('atelier', o); if (o) { avantAtelier = { ...look }; attente = null; puces(); bulle('', 1); $('#bulle').classList.remove('vis'); moi('', 1); peindreAtelier(); } else { P.set('look', look); actif(); } }
$('#bAtelier').onclick = () => { audio(); reveilSiBesoin(); actif(); atelier(true); };
$('#aFini').onclick = () => { atelier(false); sauter(10); SON.boing(); parler(hasard(['Tadaaa ! Je suis trop beau !', 'J\'adore mon nouveau look !', 'Alors, tu me trouves comment ?']), 'Fier'); };
$('#aAnnuler').onclick = () => { Object.assign(look, avantAtelier); P.set('look', look); SON.claque(); slime.onde = 1; peindreAtelier(); };
$('#aSurprise').onclick = () => {
  audio(); const n = a => Math.random() * a.length | 0, c1 = n(COULEURS); let c2 = n(COULEURS); if (c2 === c1) c2 = (c1 + 4) % COULEURS.length;
  Object.assign(look, { c1, c2, matiere: n(MATIERES), dedans: n(DEDANS), forme: n(FORMES), tete: n(TETES), yeux: n(YEUX) }); P.set('look', look); SON.boing(); sauter(9); setExpr('surpris', 1500); peindreAtelier();
};

/* ───────────── Démarrage ───────────── */
async function accueil(forcer) {
  const m = modeleChoisi();
  if (!gpu.ok) {
    $('#accTexte').textContent = gpu.msg + ' Pilou marche quand même en mode simple : câlins, jeux, blagues et petites réponses.';
    $('#accGo').style.display = 'none'; $('#accPlusTard').textContent = 'D\'accord'; ouvrir('#vAccueil'); return;
  }
  const plante = L.get('chargementEnCours', false); L.set('chargementEnCours', false);
  if (!forcer && !plante && await dejaTelecharge()) { chargerCerveau(); setTimeout(accueillir, 600); return; }
  $('#accTexte').innerHTML = `Pour discuter vraiment, Pilou doit télécharger son petit cerveau (<b>${m.nom}</b>, ${m.taille}). <b>Une seule fois</b>, de préférence en Wi-Fi. Ensuite il marche sans internet, et les conversations restent sur l'appareil.${plante ? `<br><b>La dernière fois, la page s'est arrêtée pendant : ${L.get('etapeCerveau', 'le chargement')}.</b> ${/mémoire/.test(L.get('etapeCerveau', '')) ? 'La mémoire est sans doute trop juste pour ce cerveau.' : ''}` : ''}`;
  $('#accGo').style.display = ''; $('#accPlusTard').textContent = 'Plus tard (mode simple)'; ouvrir('#vAccueil');
}
$('#accGo').onclick = async () => {
  audio(); $('#accGo').disabled = true; $('#accBarre').style.display = '';
  await chargerCerveau((r, pc) => { $('#accBarre i').style.width = pc + '%'; $('#accProg').textContent = (r.text || '').replace(/Fetching param cache/i, 'Téléchargement').replace(/Loading model from cache/i, 'Mise en mémoire').slice(0, 120); });
  $('#accGo').disabled = false; $('#accBarre').style.display = 'none'; $('#accProg').textContent = moteur ? '' : `${explication()} Pendant : ${etape}. Détail : ${erreurCerveau.slice(0, 200)}`;
  if (moteur) { fermer('#vAccueil'); sauter(10); SON.boing(); accueillir(); }
};
$('#accPlusTard').onclick = () => { audio(); fermer('#vAccueil'); etat(moteur ? '' : 'Mode simple'); accueillir(); };

(async () => {
  requestAnimationFrame(frame); majSalut(); etat('');
  if (!slime.gl) bulle('Cet appareil n\'arrive pas à afficher le slime (WebGL absent).', 0);
  await testerGpu();
  await accueil(false);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
// pour les tests
window.__pilou = { S, M, repas, SON, slime, setExpr, recevoir, emotionDe, EXPRESSIONS, REGLES, FAMILLE, carnet: () => carnet, look: () => look, profils: () => profils, attente: () => attente, endormir };
