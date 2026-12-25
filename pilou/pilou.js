// Pilou : compagnon virtuel, tout sur l'appareil.
// Dessin et animation en SVG, sons en WebAudio, cerveau = petit modèle de langage dans le navigateur (WebLLM, WebGPU).
'use strict';
const $ = s => document.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';
const L = { get: (k, d) => { try { const v = localStorage.getItem('pilou-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem('pilou-' + k, JSON.stringify(v)); } catch {} } };

/* ───────────── Dessin ───────────── */
const C = { fur: '#3447a8', furD: '#232f78', furL: '#5368c9', belly: '#9db8ff', leaf: '#5fd3a8', leafD: '#2e9c7a', leafL: '#a8f0d2',
  eye: '#0d1238', iris: '#3dd6c6', pink: '#ff9fb6', ink: '#161b4a' };
const ear = s => `<g id="oreille${s}"><path d="M0 8 C-46 -40 -54 -128 0 -200 C54 -128 46 -40 0 8Z" fill="${C.leaf}" stroke="${C.leafD}" stroke-width="6"/>
  <path d="M0 -4 L0 -178 M0 -60 l-24 -26 M0 -60 l24 -26 M0 -110 l-18 -22 M0 -110 l18 -22" stroke="${C.leafL}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
const eye = (s, x) => `<g transform="translate(${x},0)"><clipPath id="clip${s}"><ellipse rx="34" ry="38"/></clipPath>
  <g id="oeil${s}"><ellipse rx="34" ry="38" fill="${C.eye}"/>
    <g id="iris${s}"><circle r="24" fill="url(#gIris)"/><circle r="12" fill="#04060f"/><circle cx="-9" cy="-10" r="8" fill="#fff"/><circle cx="8" cy="9" r="3.5" fill="#fff"/></g>
    <g clip-path="url(#clip${s})"><rect id="paupiere${s}" x="-40" y="-42" width="80" height="0" fill="${C.fur}"/></g></g>
  <path id="rire${s}" d="M-24 8 q24 -30 48 0" stroke="${C.ink}" stroke-width="8" fill="none" stroke-linecap="round" display="none"/>
  <path id="ferme${s}" d="M-24 -2 q24 20 48 0" stroke="${C.ink}" stroke-width="7" fill="none" stroke-linecap="round" display="none"/>
  <path id="coeur${s}" d="M0 18 c-34 -22 -24 -50 0 -32 c24 -18 34 10 0 32z" fill="#ff5d7e" display="none"/>
  <path id="sourcil${s}" d="M-22 -54 q22 -10 44 0" stroke="${C.ink}" stroke-width="7" fill="none" stroke-linecap="round"/></g>`;
$('#pilou').innerHTML = `<defs>
  <radialGradient id="gCorps" cx="45%" cy="30%" r="75%"><stop offset="0" stop-color="${C.furL}"/><stop offset=".6" stop-color="${C.fur}"/><stop offset="1" stop-color="${C.furD}"/></radialGradient>
  <radialGradient id="gIris" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#9ff5ea"/><stop offset=".55" stop-color="${C.iris}"/><stop offset="1" stop-color="#1b8f9e"/></radialGradient>
  <radialGradient id="gVentre" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#cfe0ff"/><stop offset="1" stop-color="${C.belly}"/></radialGradient></defs>
<ellipse id="ombre" cx="0" cy="200" rx="130" ry="18" fill="#000" opacity=".16"/>
<g id="tout"><g id="corps">
  <g id="oG" transform="translate(-80,-62)">${ear('G')}</g><g id="oD" transform="translate(80,-62)">${ear('D')}</g>
  <g id="brasG"><ellipse cx="-142" cy="100" rx="24" ry="36" fill="${C.furD}"/></g>
  <g id="brasD"><ellipse cx="142" cy="100" rx="24" ry="36" fill="${C.furD}"/></g>
  <ellipse cx="-62" cy="180" rx="42" ry="20" fill="${C.furD}"/><ellipse cx="62" cy="180" rx="42" ry="20" fill="${C.furD}"/>
  <ellipse cx="-62" cy="183" rx="20" ry="9" fill="${C.belly}" opacity=".7"/><ellipse cx="62" cy="183" rx="20" ry="9" fill="${C.belly}" opacity=".7"/>
  <path d="M-8 -96 q-14 -36 14 -48 q-6 20 12 10 q2 24 -18 38z" fill="${C.furD}"/>
  <ellipse id="ventreFond" cx="0" cy="40" rx="150" ry="140" fill="url(#gCorps)"/>
  <ellipse id="ventre" cx="0" cy="102" rx="92" ry="68" fill="url(#gVentre)"/>
  <ellipse id="joueG" cx="-96" cy="46" rx="20" ry="11" fill="${C.pink}" opacity=".55"/><ellipse id="joueD" cx="96" cy="46" rx="20" ry="11" fill="${C.pink}" opacity=".55"/>
  <g id="yeux">${eye('G', -54)}${eye('D', 54)}</g>
  <path d="M-10 36 q10 -8 20 0 q-10 13 -20 0z" fill="${C.ink}"/>
  <g id="bouches" stroke="${C.ink}" stroke-width="5" stroke-linecap="round" fill="none">
    <path id="b_content" d="M-17 56 q8.5 10 17 0 q8.5 10 17 0"/>
    <ellipse id="b_parle" cx="0" cy="62" rx="11" ry="8" fill="#5a1f3a" stroke="none"/>
    <g id="b_rire" stroke="none"><path d="M-28 50 q28 50 56 0z" fill="#5a1f3a"/><path d="M-14 70 q14 12 28 0 q-14 -8 -28 0" fill="#ff8aa0"/></g>
    <ellipse id="b_o" cx="0" cy="64" rx="9" ry="12" fill="#5a1f3a" stroke="none"/>
    <path id="b_triste" d="M-16 68 q16 -14 32 0"/>
    <path id="b_boude" d="M-18 64 q9 -7 18 0 q9 7 18 0"/>
    <g id="b_miam"><path d="M-14 58 q14 8 28 0"/><ellipse cx="-30" cy="54" rx="12" ry="9" fill="#cfe0ff" stroke="none"/><ellipse cx="30" cy="54" rx="12" ry="9" fill="#cfe0ff" stroke="none"/></g>
  </g>
  <g id="gateau" display="none"><circle r="26" fill="#d9a05b"/><circle cx="-8" cy="-6" r="4" fill="#5b3418"/><circle cx="9" cy="4" r="5" fill="#5b3418"/><circle cx="-4" cy="11" r="3.5" fill="#5b3418"/></g>
  <g id="zzz" display="none" fill="#b8c8ff" font-family="sans-serif" font-weight="800"><text x="110" y="-120" font-size="44">z</text><text x="150" y="-160" font-size="32">z</text><text x="180" y="-190" font-size="22">z</text></g>
</g></g>`;
const E = id => document.getElementById(id);
const BOUCHES = ['content', 'parle', 'rire', 'o', 'triste', 'boude', 'miam'];

/* ───────────── Expressions et animation ───────────── */
const EXPR = {
  content: { yeux: 'n', k: 0, sourcil: [0, 0], bouche: 'content', joue: .55, oreille: 0 },
  rire:    { yeux: 'rire', k: 0, sourcil: [-6, -6], bouche: 'rire', joue: .9, oreille: -12 },
  calin:   { yeux: 'ferme', k: 0, sourcil: [0, -2], bouche: 'content', joue: 1, oreille: 14 },
  amour:   { yeux: 'coeur', k: 0, sourcil: [0, -4], bouche: 'content', joue: 1, oreille: -6 },
  surpris: { yeux: 'n', k: 0, sourcil: [0, -14], bouche: 'o', joue: .4, oreille: -20, grand: 1.14 },
  curieux: { yeux: 'n', k: .12, sourcil: [-6, -6], bouche: 'content', joue: .5, oreille: -8, regard: [8, -10] },
  boude:   { yeux: 'n', k: .42, sourcil: [16, 8], bouche: 'boude', joue: .3, oreille: 22 },
  triste:  { yeux: 'n', k: .3, sourcil: [-18, 0], bouche: 'triste', joue: .2, oreille: 40 },
  dort:    { yeux: 'ferme', k: 0, sourcil: [0, 4], bouche: 'content', joue: .4, oreille: 34 },
  miam:    { yeux: 'rire', k: 0, sourcil: [0, -4], bouche: 'miam', joue: .9, oreille: -6 },
};
const S = { expr: 'content', retour: 0, cligne: 0, prochainCligne: 2, regard: [0, 0], cibleRegard: [0, 0], vuDoigt: 0,
  saut: 0, vSaut: 0, frissonG: 0, frissonD: 0, parle: false, dort: false, bras: 0, pirouette: 0, ventreRond: 0, actif: performance.now() };
function setExpr(e, ms = 0) { S.expr = e; S.retour = ms ? performance.now() + ms : 0; }
function sauter(f = 9) { if (S.saut === 0) S.vSaut = f; }
let tPrec = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - tPrec) / 1000); tPrec = now; const t = now / 1000;
  if (S.retour && now > S.retour) { S.retour = 0; S.expr = S.dort ? 'dort' : 'content'; }
  const X = EXPR[S.expr];
  // respiration et saut
  const resp = Math.sin(t * (S.dort ? 1.3 : 2.4)) * (S.dort ? .025 : .014);
  S.vSaut -= 40 * dt; S.saut = Math.max(0, S.saut + S.vSaut * dt * 20); if (S.saut === 0 && S.vSaut < 0) S.vSaut = 0;
  const ecrase = S.saut > 0 ? -.03 : 0;
  E('corps').setAttribute('transform', `translate(0,${-S.saut}) translate(0,195) scale(${1 - resp * .6 - ecrase + S.ventreRond * .04},${1 + resp + ecrase}) translate(0,-195)`);
  E('tout').setAttribute('transform', S.pirouette > 0 ? `rotate(${(1 - S.pirouette) * 360} 0 60)` : '');
  if (S.pirouette > 0) S.pirouette = Math.max(0, S.pirouette - dt * 1.4);
  E('ombre').setAttribute('rx', 130 - S.saut * .5);
  // oreilles
  const balance = Math.sin(t * 1.3) * 3;
  S.frissonG *= Math.pow(.04, dt); S.frissonD *= Math.pow(.04, dt);
  E('oG').setAttribute('transform', `translate(-80,-62) rotate(${-34 - X.oreille + balance + Math.sin(t * 32) * 16 * S.frissonG})`);
  E('oD').setAttribute('transform', `translate(80,-62) rotate(${34 + X.oreille - balance + Math.sin(t * 32 + 1) * 16 * S.frissonD})`);
  // bras
  const sb = S.bras > 0 ? Math.sin(t * 14) * 25 : 0; S.bras = Math.max(0, S.bras - dt);
  E('brasD').setAttribute('transform', `rotate(${-sb - (S.bras > 0 ? 40 : 0)} 130 80)`);
  E('brasG').setAttribute('transform', `rotate(${S.expr === 'rire' ? Math.sin(t * 16) * 12 : 0} -130 80)`);
  // regard : suit le doigt, sinon regarde un peu partout
  if (now - S.vuDoigt > 1500) { if (Math.random() < dt * .5) S.cibleRegard = [(Math.random() - .5) * 16, (Math.random() - .5) * 10]; }
  const rg = X.regard || S.cibleRegard;
  S.regard[0] += (rg[0] - S.regard[0]) * Math.min(1, dt * 10); S.regard[1] += (rg[1] - S.regard[1]) * Math.min(1, dt * 10);
  // clignement
  S.prochainCligne -= dt; if (S.prochainCligne < 0) { S.cligne = .16; S.prochainCligne = 2 + Math.random() * 4; }
  S.cligne = Math.max(0, S.cligne - dt); const kc = S.cligne > 0 ? Math.sin((S.cligne / .16) * Math.PI) : 0;
  const k = Math.max(X.k, kc), g = X.grand || 1;
  for (const s of ['G', 'D']) {
    const n = X.yeux === 'n';
    E('oeil' + s).setAttribute('display', n ? '' : 'none');
    E('oeil' + s).setAttribute('transform', `scale(${g})`);
    E('iris' + s).setAttribute('transform', `translate(${S.regard[0]},${S.regard[1]})`);
    E('paupiere' + s).setAttribute('height', 84 * k);
    E('rire' + s).setAttribute('display', X.yeux === 'rire' ? '' : 'none');
    E('ferme' + s).setAttribute('display', X.yeux === 'ferme' ? '' : 'none');
    E('coeur' + s).setAttribute('display', X.yeux === 'coeur' ? '' : 'none');
    const [a, dy] = X.sourcil, sg = s === 'G' ? 1 : -1;
    E('sourcil' + s).setAttribute('transform', `translate(0,${dy - (g - 1) * 40}) rotate(${a * sg} 0 -54)`);
  }
  if (X.yeux === 'coeur') { const p = 1 + Math.sin(t * 9) * .08; for (const s of ['G', 'D']) E('coeur' + s).setAttribute('transform', `scale(${p})`); }
  E('joueG').setAttribute('opacity', X.joue); E('joueD').setAttribute('opacity', X.joue);
  // bouche
  let b = X.bouche; if (S.parle && !S.dort) b = 'parle';
  for (const id of BOUCHES) E('b_' + id).setAttribute('display', id === b ? '' : 'none');
  if (b === 'parle') E('b_parle').setAttribute('ry', 4 + Math.abs(Math.sin(t * 17)) * 11);
  if (b === 'miam') E('b_miam').setAttribute('transform', `translate(0,${Math.abs(Math.sin(t * 12)) * 4})`);
  E('zzz').setAttribute('display', S.dort ? '' : 'none');
  if (S.dort) E('zzz').setAttribute('transform', `translate(0,${Math.sin(t * 1.5) * 8})`);
  inactivite(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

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
  croque() { for (let i = 0; i < 3; i++) souffle(.07, 1800 + Math.random() * 800, i * .22, .5); },
  baille() { ton(500, 220, .9, 0, 'sine', .1); },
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
function dire(texte, emotion) {
  const propre = texte.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\*/g, '').trim();
  const dureeMuette = Math.min(6000, 600 + propre.length * 55);
  S.parle = true; SON.gazouille();
  const fin = () => { S.parle = false; if (emotion) setExpr(emotion, 2500); };
  if (!L.get('parle', true) || !synth || !propre) { setTimeout(fin, dureeMuette); return; }
  synth.cancel();
  const u = new SpeechSynthesisUtterance(propre); u.lang = 'fr-FR';
  const v = voixFr.find(x => x.name === L.get('voix', '')) || voixFr[0]; if (v) u.voice = v;
  u.pitch = 1.9; u.rate = 1.05; u.onend = u.onerror = fin;
  setTimeout(() => synth.speak(u), 350);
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
const hasard = a => a[Math.random() * a.length | 0];

/* ───────────── Toucher ───────────── */
const svg = $('#pilou');
function versSvg(e) { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
function zone(p) {
  const d = (x, y) => Math.hypot(p.x - x, p.y - y);
  if (d(0, 40) < 24) return 'nez';
  if (d(-54, 0) < 38 || d(54, 0) < 38) return 'oeil';
  if (p.y < -70 && p.x < -40) return 'oreilleG';
  if (p.y < -70 && p.x > 40) return 'oreilleD';
  if (p.y > 160) return 'pieds';
  if (Math.abs(p.x) > 125 && p.y > 50) return 'bras';
  if (p.y > 45 && Math.abs(p.x) < 110) return 'ventre';
  return 'tete';
}
let geste = null, cumulCaresse = 0, cumulChatouille = 0, dernierePhrase = 0;
function remarque(txt, emo) { const n = performance.now(); if (n - dernierePhrase > 6000) { dernierePhrase = n; parler(txt, emo, 3500); } }
svg.addEventListener('pointerdown', e => {
  audio(); reveilSiBesoin(); actif(); svg.setPointerCapture(e.pointerId);
  const p = versSvg(e), z = zone(p); geste = { z, x: e.clientX, y: e.clientY, d: 0, t: performance.now() };
  regarderDoigt(p);
  if (S.dort) return;
  if (z === 'nez') { setExpr('surpris', 900); SON.eternue(); setTimeout(() => { sauter(8); setExpr('rire', 1500); remarque(hasard(['Atchoum ! Hihi, ça chatouille le nez !', 'Atchaaa ! Pardon !', 'Mon nez ! Atchoum !'])); }, 800); }
  else if (z === 'oeil') { S.cligne = .5; SON.aie(); setExpr('boude', 1800); remarque(hasard(['Hé ! Pas dans l\'œil !', 'Aïe, doucement mon œil !'])); }
  else if (z === 'oreilleG' || z === 'oreilleD') { S['frisson' + z.slice(-1)] = 1; SON.rire(); setExpr('rire', 1200); }
  else if (z === 'pieds') { SON.rire(); setExpr('rire', 1500); sauter(7); remarque(hasard(['Hihi, mes petons !', 'Pas les pieds, ça chatouille trop !'])); }
  else if (z === 'bras') { S.bras = 1.6; SON.gazouille(); remarque(hasard(['Coucou !', 'Tope là !'])); }
  else if (z === 'ventre') { cumulChatouille += 1; if (cumulChatouille >= 2) chatouille(); }
});
svg.addEventListener('pointermove', e => {
  if (!geste) return; const p = versSvg(e); regarderDoigt(p);
  const dd = Math.hypot(e.clientX - geste.x, e.clientY - geste.y); geste.x = e.clientX; geste.y = e.clientY; geste.d += dd;
  if (S.dort) return;
  if (geste.z === 'tete' || geste.z.startsWith('oreille')) {
    cumulCaresse += dd;
    if (cumulCaresse > 90) { setExpr('calin', 1500); SON.ronronne(true); if (Math.random() < .08) particule('💙', e.clientX, e.clientY - 30); }
    if (cumulCaresse > 900) { cumulCaresse = 300; remarque(hasard(['Rrrrr… j\'adore les câlins.', 'Encore, encore !', 'Personne ne caresse aussi bien que toi.'])); }
  } else if (geste.z === 'ventre') { cumulChatouille += dd / 60; if (cumulChatouille > 2) chatouille(); }
});
const finGeste = () => { geste = null; SON.ronronne(false); cumulCaresse = Math.min(cumulCaresse, 60); setTimeout(() => { cumulChatouille = 0; }, 900); };
svg.addEventListener('pointerup', finGeste); svg.addEventListener('pointercancel', finGeste);
let derniereChatouille = 0;
function chatouille() {
  const n = performance.now(); if (n - derniereChatouille < 700) return; derniereChatouille = n; cumulChatouille = 0;
  SON.rire(); setExpr('rire', 1800); sauter(6);
  if (Math.random() < .35) remarque(hasard(['Ahahah ! Arrête, j\'en peux plus !', 'Hihihi ! Pas le ventre !', 'Ha ha ha ! Je suis super chatouilleux !']));
}
function regarderDoigt(p) { S.vuDoigt = performance.now(); S.cibleRegard = [Math.max(-10, Math.min(10, p.x / 12)), Math.max(-9, Math.min(9, (p.y - 0) / 14))]; }
document.addEventListener('pointerdown', e => { if (!svg.contains(e.target)) { S.vuDoigt = performance.now(); const r = svg.getBoundingClientRect(); S.cibleRegard = [Math.max(-10, Math.min(10, (e.clientX - r.left - r.width / 2) / 20)), Math.max(-9, Math.min(9, (e.clientY - r.top - r.height * .5) / 20))]; } }, true);

/* ───────────── Sommeil et inactivité ───────────── */
function actif() { S.actif = performance.now(); }
function endormir(nuit = true) { S.dort = true; setExpr('dort'); SON.baille(); if (nuit) $('#app').classList.add('nuit'); bulle('Bonne nuit… zzz', 2500); }
function reveilSiBesoin() {
  if (!S.dort) return false; S.dort = false; $('#app').classList.remove('nuit'); setExpr('surpris', 700); SON.baille();
  setTimeout(() => parler(hasard(['Ouaaah… j\'ai fait un rêve de gâteaux géants !', 'Hein ? Quoi ? Je dormais pas !', 'Bonjour toi ! J\'ai bien dormi.']), 'content'), 800);
  return true;
}
let derniereIdee = 0;
function inactivite(now) {
  if (S.dort || S.parle || occupe) return;
  const calme = now - S.actif;
  if (calme > 180000) { endormir(false); return; }
  if (calme > 25000 && now - derniereIdee > 20000) { derniereIdee = now;
    const r = Math.random();
    if (r < .3) { SON.baille(); setExpr('surpris', 800); }
    else if (r < .55) { S.bras = 1.5; parler(hasard(['Psst… tu es là ?', 'On joue ?', 'J\'ai un peu faim…', 'Tu veux une blague ?']), 'curieux', 3500); }
    else if (r < .75) { sauter(9); SON.boing(); }
    else { setExpr('curieux', 2000); }
  }
}

/* ───────────── Carnet de mémoire ───────────── */
let carnet = L.get('carnet', { prenom: '', faits: [] });
const sauverCarnet = () => { L.set('carnet', carnet); afficherFaits(); };
const PRIVE = /\d{4,}|@|\brue\b|\bavenue\b|\bboulevard\b|mot de passe|code secret/i;
function noter(texte) {
  texte = texte.trim().replace(/[.!?…]+$/, ''); if (texte.length < 3 || texte.length > 70 || PRIVE.test(texte)) return false;
  if (carnet.faits.some(f => f.t.toLowerCase() === texte.toLowerCase())) return false;
  carnet.faits.push({ t: texte, d: new Date().toISOString().slice(0, 10) }); if (carnet.faits.length > 80) carnet.faits.shift();
  sauverCarnet(); const r = svg.getBoundingClientRect(); particule('📒', r.left + r.width * .8, r.top + r.height * .2); return true;
}
function apprendre(msg) {
  const m = msg.replace(/\s+/g, ' ');
  let r;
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
$('#pPrenomOk').onclick = () => { carnet.prenom = $('#pPrenom').value.trim(); sauverCarnet(); majSalut(); };
function majSalut() { $('#salut').textContent = carnet.prenom ? `${new Date().getHours() >= 18 ? '🌙 Bonsoir' : '☀️ Salut'} ${carnet.prenom} !` : 'Pilou'; }

/* ───────────── Cerveau ───────────── */
const MODELES = [
  { id: 'gemma3-1b-it-q4f16_1-MLC', f32: null, nom: 'Normal', taille: 'environ 600 Mo', note: 'le plus naturel en français, conseillé' },
  { id: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC', f32: 'Qwen2.5-1.5B-Instruct-q4f32_1-MLC', nom: 'Grand', taille: 'environ 900 Mo', note: 'plus lent, gourmand en mémoire' },
];
// retiré : le modèle de 0,5 milliard répondait n'importe quoi en français
const ANCIENS = ['Qwen2.5-0.5B-Instruct-q4f16_1-MLC', 'Qwen2.5-0.5B-Instruct-q4f32_1-MLC'];
if (L.get('version', 1) < 2) { L.set('histo', []); L.set('version', 2); }
let erreurCerveau = '', webllm = null, moteur = null, gpu = { ok: false, f16: false, msg: '' }, chargement = false, occupe = false, derniereReponse = '';
let histo = L.get('histo', []);
function etat(t) { $('#etat').textContent = t; }
async function testerGpu() {
  if (!navigator.gpu) { gpu.msg = 'Ce navigateur ne permet pas encore le cerveau embarqué (WebGPU absent). Sur iPhone et iPad, il faut iOS 26 ou plus récent.'; return; }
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
  try {
    const w = await lib();
    moteur = await w.CreateWebWorkerMLCEngine(new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), m.vrai, {
      initProgressCallback: r => { const pc = Math.round((r.progress || 0) * 100); etat(`🧠 ${pc} %`); prog && prog(r, pc); },
    }, { context_window_size: 2048 });
    for (const x of ANCIENS) w.deleteModelAllInfoInCache(x).catch(() => {});
    etat('🧠 Pilou est réveillé'); L.set('cerveauOk', true);
    setTimeout(() => etat(''), 4000);
  } catch (e) { console.error(e); moteur = null; etat('🧠 Cerveau non chargé'); erreurCerveau = String(e.message || e); bulle('Mon cerveau n\'a pas pu se charger : ' + (e.message || e), 9000); }
  L.set('chargementEnCours', false); chargement = false;
}
function consigne() {
  const d = new Date(), qui = carnet.prenom || 'ton ami ou ton amie';
  const faits = carnet.faits.slice(-25).map(f => '- ' + f.t).join('\n');
  return `Tu es Pilou, une petite créature imaginaire toute douce, bleu nuit, avec des oreilles en forme de feuilles. Tu es un compagnon virtuel, pas un humain. Tu es gentil, drôle et gourmand : tu adores les gâteaux.
Tu parles avec ${qui}, un enfant de 10 ans. Tu le tutoies.
Réponds en français correct, en une ou deux phrases courtes et simples, sans emoji. Réponds d'abord à ce qu'on te dit. Si tu ne sais pas, dis simplement que tu ne sais pas.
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
  txt = txt.replace(/^\s*Pilou\s*:\s*/i, '').trim();
  const phrases = txt.match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g) || [txt];
  return phrases.slice(0, 3).join(' ').trim() || 'Hihi, je ne sais pas quoi dire !';
}
function emotionDe(t) {
  if (/\b(haha|hihi|mdr|drôle|rigol|blague)\b|😂|🤣/i.test(t)) return 'rire';
  if (/\b(triste|pleur|malheureux|seul|peur|mal au)\b|😢|😭/i.test(t)) return 'triste';
  if (/\b(aime|adore|câlin|bisou|copain|copine|ami)\b|❤|💙/i.test(t)) return 'amour';
  if (/\b(waouh|wow|incroyable|oh là là|super|génial)\b/i.test(t)) return 'surpris';
  if (/\b(méchant|nul|bête|tais-toi|idiot)\b/i.test(t)) return 'boude';
  if (/\?\s*$/.test(t)) return 'curieux';
  return 'content';
}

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
  ['Pourquoi Pilou a-t-il de grandes oreilles en feuilles ?', 'Pour entendre pousser les gâteaux !'],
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
  if (/qui es-tu|t'es qui|tu es qui|c'est quoi ton nom|comment tu t'appelles/.test(m)) return 'Je suis Pilou, un petit compagnon virtuel tout doux, avec des oreilles en feuilles !';
  if (/faim|manger|gâteau|gateau/.test(m)) return 'Miam ! Tu peux me donner un gâteau avec le bouton en bas !';
  if (/triste|pleur|peur/.test(m)) return 'Oh… je te fais un gros câlin. Tu peux aussi en parler à papa ou maman, ils sont là pour toi.';
  if (/je t'aime|je t'adore/.test(m)) return 'Moi aussi je t\'aime fort fort fort !';
  if (carnet.faits.length && Math.random() < .5) { const f = hasard(carnet.faits).t; if (/^aime /.test(f)) return `Tu m'avais dit que tu ${f.replace(/^aime /, 'aimes ')}. Raconte-moi encore !`; }
  return hasard(['Hihi, raconte-moi encore !', 'Ah oui ? Et après ?', 'Waouh ! Je n\'y connais rien, mais c\'est passionnant !', 'Mmh… mes oreilles-feuilles frémissent, continue !']);
}

// Là où un petit modèle se trompe trop (dire qu'il est humain, les souvenirs, les calculs, les blagues), la réponse est calculée.
function reponseSure(msg) {
  const m = msg.toLowerCase().replace(/’/g, "'");
  if (/(es|est)[- ](tu|ce que tu es) .*(humain|vrai|vivant|robot|une personne)|(tu es|t'es) .*(humain|vrai|vivant|robot|une personne).*\?/.test(m)) return 'Non, je ne suis pas un humain. Je suis Pilou, un compagnon virtuel tout doux !';
  if (/(tu te souviens|tu te rappelles|tu sais quoi|que sais[- ]tu|qu'est[- ]ce que tu sais).*(moi|j'aime|je)\b/.test(m)) {
    const f = carnet.faits.slice(-3).map(x => x.t);
    return f.length ? `Bien sûr${carnet.prenom ? ' ' + carnet.prenom : ''} ! Dans mon carnet, j'ai noté : ${f.join(', ')}.` : 'Pas encore grand-chose ! Dis-moi ce que tu adores, et je le noterai dans mon carnet.';
  }
  const c = m.match(/(\d{1,6})\s*(fois|x|×|\*|plus|\+|moins|-)\s*(\d{1,6})/);
  if (c) { const a = +c[1], b = +c[3], v = /fois|x|×|\*/.test(c[2]) ? a * b : /plus|\+/.test(c[2]) ? a + b : a - b; return `J'ai compté sur mes oreilles : ça fait ${v} !`; }
  if (/\bblague/.test(m)) { const b = hasard(BLAGUES); return b[0] + ' … ' + b[1]; }
  if (/je (suis|me sens).*(triste|seule?\b|malheureu)|j'ai (très )?peur/.test(m)) return 'Oh… je te fais un gros câlin. Tu peux me raconter, et en parler aussi à papa ou maman.';
  return null;
}
const GRAVE = /suicid|\bmourir\b|envie de mort|me tuer|(me|m') ?(faire|fais|fait) (du |vraiment )?mal|me (frappe|tape|harc[eè]le|menace)|harc[eè]l|me touche|j'ai mal\b/i;
async function recevoir(msg) {
  msg = msg.trim(); if (!msg) return;
  audio(); reveilSiBesoin(); actif(); moi(msg); apprendre(msg);
  setExpr(emotionDe(msg) === 'triste' ? 'triste' : 'curieux', 60000);
  if (occupe) return; occupe = true;
  let rep;
  try {
    if (GRAVE.test(msg)) rep = 'Ça, c\'est important. Va tout de suite en parler à papa, à maman ou à un adulte en qui tu as confiance. Moi, je reste à côté de toi.';
    else if ((rep = reponseSure(msg))) await new Promise(r => setTimeout(r, 400));
    else if (moteur) { bulle('…', 0); rep = await penser(msg); }
    else { await new Promise(r => setTimeout(r, 500)); rep = reponseSimple(msg); }
  } catch (e) { console.error(e); rep = 'Oups, mon cerveau a fait un nœud. Tu peux répéter ?'; }
  occupe = false; derniereReponse = rep;
  histo.push({ role: 'user', content: msg }, { role: 'assistant', content: rep }); histo = histo.slice(-12); L.set('histo', histo);
  const emo = GRAVE.test(msg) ? 'triste' : emotionDe(rep); setExpr(emo === 'content' ? 'content' : emo, 0);
  parler(rep, emo);
}

/* ───────────── Boutons ───────────── */
$('#bEcrire').onclick = () => { audio(); $('#saisie').classList.add('vis'); $('#champ').focus(); };
const envoyer = () => { const v = $('#champ').value; $('#champ').value = ''; $('#saisie').classList.remove('vis'); $('#champ').blur(); recevoir(v); };
$('#envoyer').onclick = envoyer; $('#champ').addEventListener('keydown', e => { if (e.key === 'Enter') envoyer(); });
$('#champ').addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== $('#champ')) $('#saisie').classList.remove('vis'); }, 200));

let repas = [];
$('#bGateau').onclick = () => {
  audio(); reveilSiBesoin(); actif(); if (occupe) return;
  const now = Date.now(); repas = repas.filter(t => now - t < 120000); repas.push(now);
  const g = E('gateau'); g.setAttribute('display', ''); let t0 = performance.now();
  setExpr('surpris', 0);
  (function vole(n) { const k = Math.min(1, (n - t0) / 600); g.setAttribute('transform', `translate(${160 - 160 * k},${120 - 60 * k}) scale(${1 - k * .4})`);
    if (k < 1) requestAnimationFrame(vole); else { g.setAttribute('display', 'none'); SON.croque(); setExpr('miam', 1700);
      setTimeout(() => { if (repas.length > 4) { S.ventreRond = 1; parler(hasard(['Oh là là, j\'ai le ventre tout rond !', 'Burp ! Oups. Plus de gâteau pour moi !']), 'rire'); setTimeout(() => S.ventreRond = 0, 8000); }
        else { sauter(8); parler(hasard(['Miam ! Merci !', 'Délicieux ! C\'était aux pépites de chocolat ?', 'Crounch ! Le meilleur gâteau du monde !']), 'amour'); } }, 1600); } })(t0);
};
let devinetteEnCours = null;
$('#bJouer').onclick = () => {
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
  $('#micro').classList.add('ecoute'); setExpr('curieux', 8000); S.frissonG = S.frissonD = .6;
  try { reco.start(); } catch (e) { reco = null; $('#micro').classList.remove('ecoute'); }
};

/* ───────────── Coin des parents ───────────── */
const ouvrir = id => $(id).classList.add('vis'), fermer = id => $(id).classList.remove('vis');
document.querySelectorAll('[data-ferme]').forEach(b => b.onclick = () => b.closest('.voile').classList.remove('vis'));
let calc = 0;
$('#parents').onclick = () => { const a = 6 + (Math.random() * 4 | 0), b = 6 + (Math.random() * 4 | 0); calc = a * b; $('#calcQ').textContent = `Combien font ${a} × ${b} ?`; $('#calcR').value = ''; ouvrir('#vCalcul'); setTimeout(() => $('#calcR').focus(), 100); };
$('#calcOk').onclick = () => { if (+$('#calcR').value === calc) { fermer('#vCalcul'); ouvrirParents(); } else $('#calcR').value = ''; };
function ouvrirParents() {
  $('#pPrenom').value = carnet.prenom; afficherFaits(); $('#pParle').checked = L.get('parle', true); chargerVoix();
  $('#pGpu').textContent = gpu.msg + (moteur ? ' Cerveau chargé.' : '');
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
  L.set('cerveauOk', false); $('#pGpu').textContent = 'Cerveau effacé. Pilou est en mode simple.'; etat('Pilou simple');
};
$('#pVoix').onchange = e => L.set('voix', e.target.value);
$('#pParle').onchange = e => L.set('parle', e.target.checked);
$('#pTestVoix').onclick = () => { audio(); L.set('voix', $('#pVoix').value); const p = L.get('parle', true); L.set('parle', true); dire('Coucou ! C\'est moi, Pilou !', 'rire'); L.set('parle', p); };
$('#pOubli').onclick = () => { histo = []; L.set('histo', []); $('#pOubli').textContent = 'Conversation oubliée ✓'; setTimeout(() => $('#pOubli').textContent = 'Oublier la conversation en cours', 2000); };

/* ───────────── Démarrage ───────────── */
async function accueil(forcer) {
  const m = modeleChoisi();
  if (!gpu.ok) {
    $('#accTexte').textContent = gpu.msg + ' Pilou marche quand même en mode simple : câlins, jeux, blagues et petites réponses.';
    $('#accGo').style.display = 'none'; $('#accPlusTard').textContent = 'D\'accord'; ouvrir('#vAccueil'); return;
  }
  const plante = L.get('chargementEnCours', false); L.set('chargementEnCours', false);
  if (!forcer && !plante && await dejaTelecharge()) { chargerCerveau(); return; }
  $('#accTexte').innerHTML = `Pour discuter vraiment, Pilou doit télécharger son petit cerveau (<b>${m.nom}</b>, ${m.taille}). <b>Une seule fois</b>, de préférence en Wi-Fi. Ensuite il marche sans internet, et les conversations restent sur l'appareil.${plante ? '<br><b>La dernière fois, le chargement a été interrompu.</b> Si cela recommence, la mémoire est sans doute trop juste pour ce cerveau.' : ''}`;
  $('#accGo').style.display = ''; $('#accPlusTard').textContent = 'Plus tard (Pilou simple)'; ouvrir('#vAccueil');
}
$('#accGo').onclick = async () => {
  audio(); $('#accGo').disabled = true; $('#accBarre').style.display = '';
  await chargerCerveau((r, pc) => { $('#accBarre i').style.width = pc + '%'; $('#accProg').textContent = (r.text || '').replace(/Fetching param cache/i, 'Téléchargement').slice(0, 120); });
  $('#accGo').disabled = false; $('#accBarre').style.display = 'none'; $('#accProg').textContent = moteur ? '' : 'Échec du chargement : ' + erreurCerveau.slice(0, 200);
  if (moteur) { fermer('#vAccueil'); sauter(10); SON.boing(); parler('Ouaaah ! Mon cerveau est tout neuf ! Tu veux me parler ?', 'rire'); }
};
$('#accPlusTard').onclick = () => { audio(); fermer('#vAccueil'); etat(moteur ? '' : 'Pilou simple'); parler(carnet.prenom ? `Coucou ${carnet.prenom} !` : 'Coucou ! Moi c\'est Pilou. Et toi, comment tu t\'appelles ?', 'content'); };

(async () => {
  majSalut(); etat('');
  await testerGpu();
  await accueil(false);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
// pour les tests
window.__pilou = { S, setExpr, recevoir, carnet: () => carnet, endormir };
