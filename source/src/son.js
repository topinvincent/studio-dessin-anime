/* ===== Le son : musique, ambiances, bruitages. Tout est fabriqué par la page, aucun fichier à charger. ===== */
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
let bruitBuf = null, salle = null;
function bruit() { if (!bruitBuf) { bruitBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = bruitBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return bruitBuf; }
function resonance() { if (!salle) { const n = AC.sampleRate * 1.6 | 0; salle = AC.createBuffer(2, n, AC.sampleRate); for (let k = 0; k < 2; k++) { const d = salle.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); } } return salle; }

/* ---------- Musiques ---------- */
/* m : mélodie sur 32 demi-temps, h : un accord par mesure [décalage, mineur], inst : son de la mélodie, bat : batterie */
const _ = null, MUSIQUES = {
  aucune: { n: 'Aucune' },
  joyeuse: { n: 'Joyeuse', bpm: 126, root: 60, inst: 'xylo', bat: 'pop', pompe: 1, h: [[0], [9, 1], [5], [7]], m: [0, 4, 7, _, 9, 7, 4, _, 9, 12, 16, _, 12, 9, 4, _, 5, 9, 12, _, 14, 12, 9, _, 7, 11, 14, 11, 7, _, 2, _] },
  douce: { n: 'Douce', bpm: 76, root: 60, inst: 'cloche', nappe: 1, h: [[0], [4, 1], [5], [7]], m: [7, _, 12, _, 16, _, 12, _, 11, _, 7, _, 4, _, _, _, 9, _, 12, _, 17, _, 16, _, 14, _, 11, _, 7, _, _, _] },
  aventure: { n: 'Aventure', bpm: 138, root: 57, inst: 'cuivre', bat: 'marche', nappe: 1, h: [[0, 1], [8], [3], [10]], m: [0, _, 0, 3, 7, _, 7, _, 8, _, 7, 5, 3, _, _, _, 3, _, 5, 7, 10, _, 12, _, 10, _, 8, 7, 5, _, 2, _] },
  mystere: { n: 'Mystère', bpm: 84, root: 57, inst: 'cloche', nappe: 1, h: [[0, 1], [0, 1], [1], [0, 1]], m: [0, _, 3, _, 6, _, 3, _, 7, _, _, 6, 3, _, _, _, 1, _, 5, _, 8, _, 5, _, 6, _, 3, _, 0, _, _, _] },
  cirque: { n: 'Cirque', bpm: 150, root: 60, inst: 'orgue', bat: 'marche', pompe: 1, h: [[0], [7], [7], [0]], m: [7, 6, 7, 6, 7, 9, 7, 4, 5, 4, 5, 4, 5, 7, 5, 2, 2, 4, 5, 7, 9, 11, 14, 11, 12, _, 7, _, 12, _, _, _] },
};
/* ambiances : nature (bruits du lieu) ou émotion (une musique qui remplace celle du film) */
const AMB = {
  dehors: { n: 'Dehors' }, pluie: { n: 'Pluie' }, vent: { n: 'Vent' }, mer: { n: 'Mer' }, nuit: { n: 'La nuit' }, ville: { n: 'Ville' }, foule: { n: 'Du monde' },
  suspense: { n: 'Suspense', emo: 1, bpm: 96, root: 45, inst: 'pizz', nappe: 2, bat: 'coeur', h: [[0, 1], [0, 1], [1], [0, 1]], m: [0, _, _, _, 0, _, _, _, 0, _, _, _, 1, _, 0, _, 0, _, _, _, 0, _, _, _, 3, _, 2, _, 1, _, _, _] },
  peur: { n: 'Peur', emo: 1, bpm: 66, root: 45, inst: 'scie', nappe: 3, bat: 'coeur', h: [[0, 1], [6, 1], [1, 1], [0, 1]], m: [12, _, _, _, _, _, 13, _, _, _, _, _, 18, _, _, _, 12, _, _, _, _, _, 11, _, _, _, 6, _, _, _, _, _] },
  surprise: { n: 'Surprise', emo: 1, bpm: 132, root: 60, inst: 'xylo', nappe: 1, bat: 'leger', h: [[0], [2], [4], [7]], m: [0, 4, 7, 12, _, _, 12, _, 2, 6, 9, 14, _, _, 14, _, 4, 8, 11, 16, _, _, 16, _, 7, 11, 14, 19, _, 23, _, _] },
  poursuite: { n: 'Poursuite', emo: 1, bpm: 172, root: 57, inst: 'pizz', bat: 'pop', pompe: 1, h: [[0, 1], [0, 1], [5, 1], [7]], m: [0, 0, 7, 0, 8, 0, 7, 0, 0, 0, 7, 0, 10, 8, 7, 3, 5, 5, 12, 5, 13, 5, 12, 5, 7, 7, 14, 7, 11, 12, 14, 11] },
  joie: { n: 'Fête', emo: 1, bpm: 128, root: 62, inst: 'cuivre', bat: 'pop', pompe: 1, h: [[0], [5], [7], [0]], m: [0, _, 4, 7, _, 12, _, 7, 9, _, 5, 9, _, 12, _, _, 11, _, 7, 11, _, 14, _, 11, 12, _, 12, 12, 12, _, _, _] },
  triste: { n: 'Triste', emo: 1, bpm: 62, root: 57, inst: 'cloche', nappe: 1, h: [[0, 1], [8], [5, 1], [7]], m: [12, _, _, 10, 7, _, _, _, 8, _, _, 7, 3, _, _, _, 5, _, _, 8, 12, _, _, _, 11, _, _, 7, 2, _, _, _] },
  magie: { n: 'Magie', emo: 1, bpm: 96, root: 64, inst: 'cloche', nappe: 1, h: [[0], [8], [3], [10]], m: [0, 7, 12, 16, 19, 16, 12, 7, 8, 12, 15, 20, 24, 20, 15, 12, 3, 7, 10, 15, 19, 15, 10, 7, 10, 14, 17, 22, 26, 22, 17, 14] },
  silence: { n: 'Silence' },
};
class Musique {
  constructor(k, dests, vol = .9) { const m = typeof k === 'string' ? MUSIQUES[k] : k; this.m = AC && m && m.m ? m : null; if (!this.m) return; this.vol = vol; this.g = AC.createGain(); this.g.gain.value = vol; dests.forEach(d => this.g.connect(d)); this.v = AC.createConvolver(); this.v.buffer = resonance(); this.vg = AC.createGain(); this.vg.gain.value = .22; this.v.connect(this.vg); this.vg.connect(this.g); this.i = 0; this.next = AC.currentTime + .08; }
  note(n, t, d, type, v, at = .012, eff = 1) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = hz(n); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0006, t + Math.max(d, at + .05)); o.connect(g); g.connect(this.g); if (eff) g.connect(this.v); o.start(t); o.stop(t + Math.max(d, at + .05) + .05); return o; }
  coup(t, type, f, d, v) { const n = AC.createBufferSource(), q = AC.createBiquadFilter(), g = AC.createGain(); n.buffer = bruit(); q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0006, t + d); n.connect(q); q.connect(g); g.connect(this.g); n.start(t, Math.random()); n.stop(t + d + .02); }
  caisse(t, v = .3) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .13); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + .2); o.connect(g); g.connect(this.g); o.start(t); o.stop(t + .22); }
  chant(n, t, s) { // la mélodie, selon l'instrument
    const N = this.note.bind(this); switch (this.m.inst) {
      case 'xylo': N(n + 12, t, .32, 'sine', .085, .004); N(n + 24, t, .1, 'sine', .035, .003); N(n + 31, t, .05, 'sine', .02, .002); break;
      case 'cloche': N(n + 12, t, 1.5, 'sine', .06, .006); N(n + 24, t, .8, 'sine', .018, .004); N(n + 31, t, .4, 'sine', .008, .004); break;
      case 'cuivre': N(n, t, s * 1.6, 'sawtooth', .022, .03); N(n + 12, t, s * 1.5, 'triangle', .05, .02); break;
      case 'orgue': N(n + 12, t, s * 1.3, 'square', .018, .01); N(n, t, s * 1.3, 'triangle', .04, .01); break;
      case 'pizz': N(n + 12, t, .22, 'triangle', .13, .004); N(n + 24, t, .07, 'square', .012, .002); break;
      case 'scie': { const o = N(n + 24, t, s * 7, 'sine', .035, .5), l = AC.createOscillator(), g = AC.createGain(); l.frequency.value = 5.5; g.gain.value = 9; l.connect(g); g.connect(o.frequency); l.start(t); l.stop(t + s * 7 + .1); }
    }
  }
  tick(doux, couvre) {
    if (!this.m) return; const m = this.m, s = 30 / m.bpm; this.g.gain.setTargetAtTime(couvre ? 0 : this.vol * (doux ? .36 : 1), AC.currentTime, couvre ? .3 : .15); if (this.next < AC.currentTime) this.next = AC.currentTime + .05;
    while (this.next < AC.currentTime + .5) {
      const i = this.i % 32, t = this.next, [r, mi] = m.h[i >> 3], R = m.root + r, ac = [0, mi ? 3 : 4, 7], tour = this.i >> 5, n = m.m[i]; if (n != null && !(tour % 4 === 3 && i < 8 && !m.emo)) this.chant(m.root + n, t, s);
      if (i % 8 === 0) { if (m.nappe) for (const a of m.nappe === 3 ? [0, 1, 6] : ac) for (const w of [0, .06]) this.note(R + a + w + (m.root < 50 ? 12 : 0), t, s * 8.6, m.nappe > 1 ? 'sawtooth' : 'triangle', m.nappe > 1 ? .009 : .018, s * 2); if (!m.pompe) this.note(R - 12 + (m.root < 50 ? 12 : 0), t, s * 7, 'triangle', .12, .02, 0); }
      if (m.pompe) { if (i % 4 === 0) this.note(R - 12 + (i % 8 ? 7 : 0) - (R > 66 ? 12 : 0), t, s * 1.6, 'triangle', .16, .008, 0); if (i % 4 === 2) for (const a of ac) this.note(R + a, t, s * .8, 'triangle', .03, .006); }
      if (m.bat === 'pop') { if (i % 4 === 0) this.caisse(t, .2); if (i % 8 === 4) this.coup(t, 'bandpass', 1900, .13, .1); this.coup(t, 'highpass', 8000, .035, i % 2 ? .02 : .035); }
      if (m.bat === 'marche') { if (i % 4 === 0) this.caisse(t, .22); if (i % 4 === 2 || i % 16 === 15) this.coup(t, 'bandpass', 2400, .07, .06); } if (m.bat === 'leger' && i % 2 === 0) this.coup(t, 'highpass', 7000, .05, .03); if (m.bat === 'coeur' && (i % 8 === 0 || i % 8 === 2)) this.caisse(t, i % 8 ? .2 : .32);
      this.i++; this.next += s;
    }
  }
  stop() { if (!this.m) return; const g = this.g; g.gain.cancelScheduledValues(AC.currentTime); g.gain.setTargetAtTime(0, AC.currentTime, .15); setTimeout(() => g.disconnect(), 900); }
}
/* ---------- Météo et lieux : bruits continus, avec de petits événements ---------- */
class Fond { // une nappe de bruit filtré dont on règle le volume et la hauteur
  constructor(dests) { if (!AC) return; this.n = AC.createBufferSource(); this.n.buffer = bruit(); this.n.loop = true; this.f = AC.createBiquadFilter(); this.f.type = 'lowpass'; this.g = AC.createGain(); this.g.gain.value = 0; this.n.connect(this.f); this.f.connect(this.g); dests.forEach(d => this.g.connect(d)); this.n.start(); }
  regle(v, f, k = .1) { if (!this.g) return; this.g.gain.setTargetAtTime(Math.max(0, v), AC.currentTime, k); this.f.frequency.setTargetAtTime(f, AC.currentTime, k); }
  stop() { if (!this.g) return; this.g.gain.setTargetAtTime(0, AC.currentTime, .1); const { n, g } = this; setTimeout(() => { try { n.stop(); g.disconnect(); } catch (e) { } }, 700); }
}
class Ambiance {
  constructor(dests) { this.d = dests; this.met = new Fond(dests); this.lieu = new Fond(dests); this.br = new Bruiteur(dests); this.ev = 0; }
  choisir(v, auto) { if (this.v === v) return; this.v = v; this.auto = auto; this.mus?.stop(); this.mus = AMB[v]?.emo ? new Musique(AMB[v], this.d, 1) : null; this.ev = 0; }
  get couvre() { return !!AMB[this.v]?.emo; }
  tick(m, t, tete, doux) {
    if (!AC) return; const k = { pluie: [.05, 2600], orage: [.085, 2000], vent: [.05 + .035 * Math.sin(t * 1.3), 480 + 200 * Math.sin(t * .9)] }[m] || (tete ? [.03, 3000] : [0, 800]); let v = k[0], f = k[1]; const q = t % 4.6; if (m === 'orage' && q > .25 && q < 2) { v += .5 * Math.exp(-(q - .25) * 2.2); f = 240; } this.met.regle(v, f, .08);
    const a = this.v, o = Math.sin(t * .75), g = (this.auto ? .5 : 1) * (doux ? .55 : 1), L = { dehors: [.012 + .006 * o, 700], pluie: [.06, 2800], vent: [.06 + .035 * Math.sin(t * 1.1), 480 + 220 * Math.sin(t * .8)], mer: [.025 + .06 * Math.max(0, o) ** 2, 500 + 900 * Math.max(0, o)], nuit: [.008, 500], ville: [.035, 210], foule: [.03 + .008 * Math.sin(t * 7), 620], peur: [.022 + .016 * Math.sin(t * .9), 330] }[a] || [0, 600]; this.lieu.regle(L[0] * g, L[1], .15); this.mus?.tick(doux);
    if (!this.ev) this.ev = t + .4; if (t < this.ev) return; const r = Math.random(), J = (n, vol, h) => this.br.joue(n, 0, vol * g, h); this.ev = t + 1 + r * 2.4;
    if (a === 'dehors') J('oiseau', .5, .85 + r * .5); else if (a === 'nuit') { J(r < .15 ? 'hibou' : 'grillon', .5, .95 + r * .1); if (r >= .15) this.ev = t + .55 + r * .5; } else if (a === 'mer' && r < .3) J('mouette', .4, .9 + r); else if (a === 'ville') { J(r < .35 ? 'klaxon' : 'passe', r < .35 ? .1 : .5, .8 + r * .4); } else if (a === 'foule') { J(r < .3 ? 'rire' : 'blabla', .25, .7 + r * .8); this.ev = t + .3 + r * .6; } else if (a === 'pluie') { J('goutte', .25, .7 + r * .7); this.ev = t + .2 + r * .5; } else if (a === 'peur' && r < .4) J('grince', .3, .6 + r);
  }
  stop() { this.met.stop(); this.lieu.stop(); this.mus?.stop(); this.br.stop(); }
}
/* quand rien n'est choisi, le décor donne un fond discret */
const ambDuDecor = (bg, nuit) => nuit && ['prairie', 'foret', 'plage', 'desert', 'chateau'].includes(bg.k) || bg.k === 'nuit' ? 'nuit' : { prairie: 'dehors', foret: 'dehors', chateau: 'dehors', plage: 'mer', ville: 'ville', route: 'ville', neige: 'vent', desert: 'vent', cirque: 'foule', magasin: 'foule' }[bg.k] || null;

/* ---------- Bruitages ---------- */
const BRUITS = {
  /* à choisir sur la ligne de son */
  rire: ['Rires', 'gens', (B, h) => { for (let i = 0; i < 6; i++) B.voix(i * .145, .1, 420 * h * (1.12 - i * .045), 330 * h * (1.1 - i * .045), 'a', .3 * (1 - i * .09), .25); }],
  applaudir: ['Applaudir', 'gens', B => { for (let i = 0; i < 70; i++) B.br(Math.random() * 1.9, .03, 'bandpass', 1100 + Math.random() * 1200, 0, .13 * Math.min(1, 1.6 - i / 60)); }],
  oh: ['Oh !', 'gens', (B, h) => { for (const [d, k] of [[0, 1], [.03, 1.26], [.05, .8]]) B.voix(d, .75, 230 * h * k, 330 * h * k, 'o', .16); }],
  bravo: ['Hourra !', 'gens', (B, h) => { for (const k of [1, 1.25, .8, 1.5]) { B.voix(Math.random() * .06, .2, 300 * h * k, 330 * h * k, 'o', .12); B.voix(.24, .8, 330 * h * k, 480 * h * k, 'a', .14); } }],
  boum: ['Boum !', 'choc', (B, h) => { B.ton(0, .55, 'sine', 120 * h, 34, .7); B.br(0, .5, 'lowpass', 900, 90, .5); }],
  boing: ['Boing', 'choc', (B, h) => { B.ton(0, .75, 'triangle', 170 * h, 300 * h, .34, { vib: [15, 70], fin: 190 * h }); }],
  casse: ['Ça casse', 'choc', B => { B.br(0, .1, 'highpass', 3000, 0, .4); for (let i = 0; i < 16; i++) B.ton(.02 + Math.random() * .5, .16, 'sine', 2200 + Math.random() * 3800, 0, .06); }],
  plouf: ['Plouf', 'choc', (B, h) => { B.br(0, .45, 'bandpass', 500, 1700, .5); B.ton(.05, .16, 'sine', 260 * h, 700, .22); for (let i = 0; i < 5; i++) B.ton(.25 + i * .09, .07, 'sine', 500 + Math.random() * 500, 1100, .1); }],
  pouet: ['Pouet', 'choc', (B, h) => { B.ton(0, .17, 'sawtooth', 330 * h, 300 * h, .17, { lp: 1500 }); B.ton(.2, .3, 'sawtooth', 250 * h, 225 * h, .19, { lp: 1300 }); }],
  prout: ['Prout', 'choc', (B, h) => { B.ton(0, .55, 'sawtooth', 95 * h, 66 * h, .26, { vib: [27, 26], lp: 650 }); }],
  toc: ['Toc toc', 'objets', B => { for (const d of [0, .2, .4]) { B.ton(d, .09, 'triangle', 240, 150, .5); B.br(d, .04, 'bandpass', 900, 0, .35); } }],
  porte: ['Porte', 'objets', B => { B.joue('grince', 0, .5); B.ton(.75, .2, 'sine', 105, 55, .6); B.br(.75, .1, 'lowpass', 700, 0, .5); }],
  sonnette: ['Sonnette', 'objets', B => { for (const [d, n] of [[0, 76], [.38, 72]]) { B.ton(d, .9, 'sine', hz(n), 0, .25); B.ton(d, .4, 'sine', hz(n + 19), 0, .07); } }],
  telephone: ['Téléphone', 'objets', B => { for (const d of [0, .9]) for (let i = 0; i < 9; i++) B.ton(d + i * .055, .06, 'square', i % 2 ? 1050 : 830, 0, .045); }],
  klaxon: ['Klaxon', 'objets', (B, h) => { for (const [d, l] of [[0, .14], [.2, .36]]) for (const f of [392, 494]) B.ton(d, l, 'sawtooth', f * h, 0, .1, { lp: 1900, tenu: 1 }); }],
  sirene: ['Sirène', 'objets', B => { for (let i = 0; i < 4; i++) B.ton(i * .4, .4, 'triangle', i % 2 ? 440 : 587, 0, .15, { tenu: 1 }); }],
  aboie: ['Chien', 'animaux', (B, h) => { for (const d of [0, .26]) { B.voix(d, .13, 330 * h, 190 * h, 'a', .5); B.br(d, .1, 'bandpass', 800, 400, .22); } }],
  miaule: ['Chat', 'animaux', (B, h) => { B.voix(0, .62, 560 * h, 430 * h, 'ia', .3, 0, 800 * h); }],
  oiseau: ['Oiseau', 'animaux', (B, h) => { const n = 2 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) B.ton(i * .11, .08, 'sine', (2500 + Math.random() * 700) * h, (3300 + Math.random() * 900) * h, .06); }],
  tonnerre: ['Tonnerre', 'magie', B => { B.br(0, .15, 'highpass', 1500, 0, .3); B.br(.06, 2.2, 'lowpass', 420, 60, .9); }],
  magie: ['Magie', 'magie', (B, h) => { [0, 4, 7, 12, 16, 19, 24, 28].forEach((n, i) => B.ton(i * .055, .55, 'sine', hz(74 + n) * h, 0, .1)); B.br(0, .8, 'highpass', 6000, 9000, .03); }],
  tada: ['Tada !', 'magie', B => { for (const [d, l] of [[0, .13], [.17, .95]]) for (const n of [60, 64, 67, 72]) { B.ton(d, l, 'sawtooth', hz(n), 0, .055, { lp: 2600, tenu: 1 }); } B.br(.17, .9, 'highpass', 5000, 0, .06); }],
  rate: ['Oh non...', 'magie', B => { [62, 61, 60, 59].forEach((n, i) => B.ton(i * .34, i === 3 ? .95 : .3, 'sawtooth', hz(n), i === 3 ? hz(n) * .94 : 0, .13, { lp: 950, tenu: 1, vib: i === 3 ? [6, 9] : 0 })); }],
  roulement: ['Tambour', 'magie', B => { for (let i = 0; i < 34; i++) B.br(i * .045, .06, 'bandpass', 1300, 0, .08 + i * .008); B.ton(1.56, .4, 'sine', 120, 45, .6); B.br(1.56, 1, 'highpass', 5000, 0, .22); }],
  choc: ['Choc !', 'magie', B => { for (const n of [36, 37, 42, 48, 54]) B.ton(0, 1.4, 'sawtooth', hz(n), 0, .075, { lp: 1500 }); B.ton(0, .5, 'sine', 110, 40, .5); }],
  tictac: ['Tic tac', 'magie', B => { for (let i = 0; i < 6; i++) B.br(i * .42, .03, 'bandpass', i % 2 ? 1700 : 2400, 0, .5, 9); }],
  /* joués tout seuls, selon l'action */
  pas: [0, 0, (B, h) => { B.ton(0, .06, 'sine', 125 * h, 65, .24); B.br(0, .05, 'lowpass', 950, 300, .18); }], herbe: [0, 0, (B, h) => { B.br(0, .085, 'bandpass', 1500 * h, 800, .13); B.ton(0, .05, 'sine', 100 * h, 60, .13); }], sable: [0, 0, B => B.br(0, .13, 'bandpass', 2300, 1500, .1)], neige: [0, 0, B => { B.br(0, .07, 'bandpass', 900, 1500, .17); B.br(.06, .07, 'bandpass', 1400, 700, .13); }], flaque: [0, 0, (B, h) => { B.br(0, .1, 'bandpass', 700, 1700, .17); B.ton(.02, .05, 'sine', 420 * h, 800, .06); }], metal: [0, 0, (B, h) => { B.ton(0, .09, 'square', 190 * h, 130, .06, { lp: 900 }); B.ton(0, .13, 'sine', 640 * h, 600, .05); }],
  saut: [0, 0, (B, h) => { B.ton(0, .3, 'sine', 230 * h, 720 * h, .17); B.br(0, .2, 'bandpass', 600, 1900, .1); }], atterrit: [0, 0, B => { B.ton(0, .13, 'sine', 135, 52, .42); B.br(0, .09, 'lowpass', 800, 0, .25); }], chute: [0, 0, (B, h) => B.ton(0, .48, 'sine', 1150 * h, 330 * h, .13, { vib: [7, 22] })], patatras: [0, 0, B => { B.ton(0, .32, 'sine', 125, 40, .6); B.br(0, .24, 'lowpass', 1200, 200, .45); B.ton(.14, .4, 'triangle', 190, 260, .1, { vib: [14, 40] }); }],
  fouet: [0, 0, B => B.br(0, .24, 'bandpass', 500, 2600, .2)], swish: [0, 0, B => B.br(0, .15, 'bandpass', 900, 2200, .08)], dents: [0, 0, B => { for (let i = 0; i < 18; i++) B.br(i * .075, .02, 'bandpass', 2300 + (i % 2) * 700, 0, .2, 6); }], hop: [0, 0, (B, h) => B.ton(0, .17, 'sine', 330 * h, 690 * h, .18)], pop: [0, 0, (B, h) => B.ton(0, .09, 'sine', 360 * h, 950 * h, .3)], pose: [0, 0, B => { B.ton(0, .09, 'triangle', 210, 105, .36); B.br(0, .05, 'lowpass', 1500, 0, .22); }], disparait: [0, 0, B => { B.br(0, .4, 'bandpass', 1900, 350, .3); B.ton(0, .3, 'sine', 800, 180, .13); }], monte: [0, 0, B => B.ton(0, .75, 'triangle', 200, 880, .15)], descend: [0, 0, B => B.ton(0, .75, 'triangle', 880, 200, .15)], ding: [0, 0, B => { B.ton(0, 1, 'sine', 1318, 0, .2); B.ton(0, .5, 'sine', 2637, 0, .07); }],
  petitrire: [0, 0, (B, h) => { for (let i = 0; i < 4; i++) B.voix(i * .12, .085, 470 * h * (1.08 - i * .035), 380 * h, i % 2 ? 'a' : 'i', .26 * (1 - i * .1), .3); }], hoquet: [0, 0, (B, h) => { B.br(0, .3, 'bandpass', 1300 * h, 2600 * h, .2, 3); B.voix(.05, .24, 380 * h, 660 * h, 'a', .1); }], grr: [0, 0, (B, h) => B.voix(0, .55, 105 * h, 85 * h, 'o', .5, 0, 0, [24, 22])], sanglot: [0, 0, (B, h) => { for (const d of [0, .34]) { B.br(d, .13, 'bandpass', 1500, 2300, .1); B.voix(d + .12, .22, 430 * h, 270 * h, 'a', .2, .2); } }], brr: [0, 0, (B, h) => B.voix(0, .6, 330 * h, 300 * h, 'i', .18, 0, 0, [11, 34])], soupir: [0, 0, (B, h) => { B.br(0, .5, 'bandpass', 1100, 600, .09); B.voix(.02, .5, 420 * h, 280 * h, 'a', .12, .2); }], ronfle: [0, 0, (B, h) => { B.voix(0, .8, 85 * h, 75 * h, 'o', .32, .4, 0, [28, 18]); B.ton(.95, .5, 'sine', 700, 1150, .05); }], hibou: [0, 0, B => { B.ton(0, .3, 'sine', 400, 370, .17); B.ton(.42, .5, 'sine', 400, 350, .17); }], blabla: [0, 0, (B, h) => { for (let i = 0; i < 3; i++) B.voix(i * .13, .1, (170 + Math.random() * 90) * h, 180 * h, 'aoi'[Math.random() * 3 | 0], .12); }],
  pleurer: [0, 0, (B, h) => { for (const [d, l, v] of [[0, .5, .34], [.56, .2, .2], [.8, .42, .3]]) { B.voix(d, l, 520 * h, 330 * h, 'a', v, .12, 640 * h, [8, 26]); B.br(d + l - .05, .1, 'bandpass', 1700, 2600, .09); } }], baille: [0, 0, (B, h) => B.voix(0, 1.05, 260 * h, 170 * h, 'oa', .24, .25, 390 * h)], beurk: [0, 0, (B, h) => { B.voix(0, .2, 210 * h, 190 * h, 'o', .3); B.voix(.18, .36, 230 * h, 130 * h, 'a', .34, .15, 0, [30, 20]); }], nananere: [0, 0, (B, h) => { for (const [d, n] of [[0, 1], [.16, .84], [.32, 1.12], [.48, 1]]) B.voix(d, .14, 390 * h * n, 380 * h * n, 'a', .24); }],
  machoire: [0, 0, (B, h) => { B.ton(0, .42, 'sine', 900 * h, 190, .2); B.ton(.42, .5, 'triangle', 170, 210, .34, { vib: [13, 55] }); B.br(.42, .12, 'lowpass', 1200, 0, .35); }], rage: [0, 0, (B, h) => { B.voix(0, 1, 120 * h, 95 * h, 'oa', .5, .5, 150 * h, [27, 32]); for (let i = 0; i < 12; i++) B.ton(.1 + i * .075, .05, 'sine', 380 + Math.random() * 500, 1100, .07); }], slurp: [0, 0, (B, h) => { B.br(0, .42, 'bandpass', 700, 3000, .24, 4); B.voix(.45, .5, 300 * h, 230 * h, 'a', .22); }], cuicui: [0, 0, B => { B.ton(0, .7, 'triangle', 900, 700, .1, { vib: [9, 90] }); for (const d of [.25, .5, .75, 1]) B.joue('oiseau', d, 1.6, 1.15); }], bouilloire: [0, 0, B => { B.ton(0, .95, 'sine', 700, 2300, .14, { vib: [18, 40] }); B.br(.55, .75, 'highpass', 3200, 0, .2); B.br(0, .9, 'bandpass', 500, 2400, .13); }], gargouille: [0, 0, (B, h) => { for (let i = 0; i < 7; i++) B.ton(i * .1, .12, 'sine', (110 + Math.random() * 90) * h, 260, .2); B.voix(.75, .28, 160 * h, 110 * h, 'o', .35, .2, 0, [26, 18]); }],
  scintille: [0, 0, B => { [0, 7, 4, 12, 9, 16].forEach((n, i) => B.ton(i * .09, .4, 'sine', hz(84 + n), 0, .09)); }], hypno: [0, 0, B => { B.ton(0, 1.5, 'sine', 330, 330, .2, { vib: [3.2, 90] }); B.ton(0, 1.5, 'triangle', 332, 330, .08, { vib: [3.2, 90] }); }], pfff: [0, 0, (B, h) => { B.br(0, .6, 'bandpass', 1600, 700, .16); B.voix(.5, .3, 190 * h, 160 * h, 'o', .14); }], goutteg: [0, 0, B => { B.ton(0, .32, 'sine', 1150, 520, .16); B.ton(.34, .09, 'sine', 700, 1500, .14); }], pierre: [0, 0, B => { for (let i = 0; i < 7; i++) B.br(i * .06, .06, 'bandpass', 700 + Math.random() * 900, 0, .35, 3); B.ton(.45, .3, 'sine', 110, 45, .6); B.br(.45, .12, 'lowpass', 900, 0, .4); }],
  grillon: [0, 0, (B, h) => { for (let i = 0; i < 4; i++) B.ton(i * .045, .032, 'sine', 4300 * h, 0, .032); }], mouette: [0, 0, (B, h) => { for (let i = 0; i < 3; i++) B.voix(i * .27, .22, 950 * h, 700 * h, 'a', .12); }], goutte: [0, 0, (B, h) => B.ton(0, .05, 'sine', 950 * h, 1700 * h, .09)], passe: [0, 0, B => { B.br(0, 1.1, 'bandpass', 240, 330, .28, 1, .5); }], grince: [0, 0, (B, h) => B.ton(0, .7, 'sawtooth', 300 * h, 520 * h, .08, { vib: [21, 60], lp: 2200 })], croque: [0, 0, B => { for (const d of [0, .22]) for (let i = 0; i < 4; i++) B.br(d + i * .018, .03, 'bandpass', 1300 + Math.random() * 1700, 0, .33); }], page: [0, 0, B => { B.br(0, .28, 'highpass', 2500, 5200, .13); }], tap: [0, 0, B => { for (const d of [0, .2]) B.ton(d, .08, 'sine', 170, 90, .4); }], sonvelo: [0, 0, B => { for (const d of [0, .16]) { B.ton(d, .5, 'sine', 2093, 0, .12); B.ton(d, .3, 'sine', 3136, 0, .06); } }], portiere: [0, 0, B => { B.ton(0, .16, 'sine', 120, 60, .45); B.br(0, .09, 'lowpass', 1300, 0, .35); }], aile: [0, 0, B => B.br(0, .19, 'lowpass', 750, 250, .22)],
};
const GENRES = { gens: 'Les gens', animaux: 'Les animaux', choc: 'Ça tombe, ça saute', objets: 'Les objets', magie: 'Suspense et surprises' };
const VOYEL = { a: [[850, 7], [1400, 8]], o: [[480, 7], [900, 8]], i: [[320, 7], [2500, 10]] };
const DESSINS_SON = { dehors: '🌳', pluie: '🌧️', vent: '🍃', mer: '🌊', nuit: '🌙', ville: '🏙️', foule: '👥', suspense: '🕵️', peur: '👻', surprise: '😮', poursuite: '🏃', joie: '🎉', triste: '😢', magie: '✨', silence: '🔇', rire: '😂', applaudir: '👏', oh: '😲', bravo: '🙌', boum: '💥', boing: '🦘', casse: '🥛', plouf: '💦', pouet: '📯', prout: '💨', toc: '✊', porte: '🚪', sonnette: '🔔', telephone: '📞', klaxon: '🚗', sirene: '🚨', aboie: '🐶', miaule: '🐱', oiseau: '🐦', tonnerre: '⛈️', tada: '🎺', rate: '🙈', roulement: '🥁', choc: '😱', tictac: '⏰' };
const NIVEAU = { toc: .6, porte: .6, tap: .5, roulement: .6, boum: 1.3, fouet: 4, swish: 4, sable: 4, neige: 2.4, flaque: 2.4, miaule: 3, prout: 1.4, herbe: 1.7, metal: 1.6, page: 2, telephone: 1.6, applaudir: 1.8, tictac: 1.8, dents: 1.7, soupir: 1.6, baille: 1.5, brr: 1.4, hoquet: 1.7, aile: 2.4 }; // tous les bruits à peu près aussi forts
class Bruiteur {
  constructor(dests, vol = 1.9) { this.fonds = {}; this.vol = vol; if (!AC) return; this.g = AC.createGain(); this.g.gain.value = vol; const c = AC.createDynamicsCompressor(); this.g.connect(c); dests.forEach(d => c.connect(d)); this.c = c; }
  joue(nom, dans = 0, vol = 1, h = 1) { const b = BRUITS[nom]; if (!b || !this.g || vol <= 0) return; const s = AC.createGain(); s.gain.value = vol * (NIVEAU[nom] || 1); s.connect(this.g); const av = [this.s, this.t]; this.s = s; this.t = Math.max(AC.currentTime, (av[1] && this.in ? av[1] : AC.currentTime)) + dans + .005; const im = this.in; this.in = true; try { b[2](this, h); } finally { this.in = im; [this.s, this.t] = av; } setTimeout(() => s.disconnect(), (dans + 5) * 1000); }
  env(d0, d, v, tenu, att = .006) { const g = AC.createGain(), t = this.t + d0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); if (tenu) g.gain.setValueAtTime(v, t + Math.max(att, d - .05)); g.gain.exponentialRampToValueAtTime(.0005, t + Math.max(d, att + .02)); g.connect(this.s); return [g, t]; }
  ton(d0, d, type, f0, f1, v, o = {}) { let [g, t] = this.env(d0, d, v, o.tenu); const n = AC.createOscillator(); n.type = type; n.frequency.setValueAtTime(f0, t); if (f1) n.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d * (o.fin ? .5 : 1)); if (o.fin) n.frequency.exponentialRampToValueAtTime(o.fin, t + d); if (o.vib) this.vib(n, t, d, o.vib); if (o.lp) { const q = AC.createBiquadFilter(); q.frequency.value = o.lp; n.connect(q); q.connect(g); } else n.connect(g); n.start(t); n.stop(t + d + .03); }
  vib(n, t, d, [f, a]) { const l = AC.createOscillator(), g = AC.createGain(); l.frequency.value = f; g.gain.value = a; l.connect(g); g.connect(n.frequency); l.start(t); l.stop(t + d + .03); }
  br(d0, d, type, f0, f1, v, Q = 1, att) { const [g, t] = this.env(d0, d, v, 0, att), n = AC.createBufferSource(), q = AC.createBiquadFilter(); n.buffer = bruit(); n.loop = true; q.type = type; q.Q.value = Q; q.frequency.setValueAtTime(f0, t); if (f1) q.frequency.exponentialRampToValueAtTime(f1, t + d); n.connect(q); q.connect(g); n.start(t, Math.random() * 1.5); n.stop(t + d + .03); }
  voix(d0, d, f0, f1, son, v, souffle = 0, mi = 0, vib) { // petite voix : corde vocale et résonances de la bouche
    const [g, t] = this.env(d0, d, v * 1.6, 0, .025), n = AC.createOscillator(); n.type = 'sawtooth'; n.frequency.setValueAtTime(f0, t); if (mi) n.frequency.exponentialRampToValueAtTime(mi, t + d * .45); n.frequency.exponentialRampToValueAtTime(f1, t + d); if (vib) this.vib(n, t, d, vib); let s = null; if (souffle) { s = AC.createBufferSource(); s.buffer = bruit(); const k = AC.createGain(); k.gain.value = souffle; s.connect(k); s.k = k; }
    const A = VOYEL[son[0]], Z = VOYEL[son[son.length - 1]]; A.forEach(([f, Q], i) => { const q = AC.createBiquadFilter(), k = AC.createGain(); q.type = 'bandpass'; q.Q.value = Q * .7; q.frequency.setValueAtTime(f, t); if (Z !== A) q.frequency.exponentialRampToValueAtTime(Z[i][0], t + d * .7); k.gain.value = i ? .55 : 1; n.connect(q); if (s) s.k.connect(q); q.connect(k); k.connect(g); }); n.start(t); n.stop(t + d + .03); if (s) { s.start(t, Math.random()); s.stop(t + d + .03); }
  }
  /* bruits qui durent : moteurs, roues... on règle leur volume à chaque image */
  moteur(k, v, h = 1) {
    if (!this.g) return; let m = this.fonds[k]; if (!m) {
      if (v <= 0) return; const D = { fauteuil: ['sawtooth', 92, 520, .055, .012, 900], voiture: ['sawtooth', 62, 380, .13, .03, 500], avion: ['sawtooth', 88, 620, .1, .05, 900], fusee: ['sine', 50, 300, .05, .3, 700], bateau: ['sine', 70, 200, .02, .1, 900], roule: ['sine', 60, 200, .01, .1, 1100], velo: ['sine', 60, 200, .0001, .03, 2600], tapis: ['sine', 660, 1500, .025, .025, 4000] }[k]; if (!D) return; m = this.fonds[k] = { g: AC.createGain(), o: AC.createOscillator(), n: AC.createBufferSource(), f: D[1], v: 0 };
      const q = AC.createBiquadFilter(), g1 = AC.createGain(), q2 = AC.createBiquadFilter(), g2 = AC.createGain(); m.o.type = D[0]; m.o.frequency.value = D[1]; q.frequency.value = D[2]; g1.gain.value = D[3]; m.o.connect(q); q.connect(g1); g1.connect(m.g); m.n.buffer = bruit(); m.n.loop = true; q2.type = 'bandpass'; q2.frequency.value = D[5]; g2.gain.value = D[4]; m.n.connect(q2); q2.connect(g2); g2.connect(m.g); m.g.gain.value = 0; const bas = AC.createGain(); bas.gain.value = .5; m.g.connect(bas); bas.connect(this.g); m.o.start(); m.n.start();
    } m.vu = 1; m.g.gain.setTargetAtTime(v, AC.currentTime, .09); m.o.frequency.setTargetAtTime(m.f * h, AC.currentTime, .12);
  }
  fin() { for (const k in this.fonds) { const m = this.fonds[k]; if (!m.vu) m.g.gain.setTargetAtTime(0, AC.currentTime, .1); m.vu = 0; } }
  stop() { if (!this.g) return; this.g.gain.setTargetAtTime(0, AC.currentTime, .06); const { c, fonds } = this; this.g = null; setTimeout(() => { for (const k in fonds) try { fonds[k].o.stop(); fonds[k].n.stop(); } catch (e) { } c.disconnect(); }, 500); }
}
/* ---------- Bruitages automatiques ---------- */
const timbre = f => f ? .62 + clamp(f.voice?.pitch ?? 1, .1, 2) * .42 : 1; // chacun rit et pleure avec sa hauteur de voix
const SOLS = { prairie: 'herbe', foret: 'herbe', chateau: 'herbe', plage: 'sable', desert: 'sable', neige: 'neige', mer: 'flaque', espace: 'sable', nuit: 'herbe', usine: 'metal' };
const BR_OBJ = { baguette: 'magie', telephone: 'telephone', parapluie: 'fouet', livre: 'page', micro: 'tap', glace: 'croque', pizza: 'croque', burger: 'croque', pomme: 'croque', gateau: 'croque' };
const BR_EXPR = { rire: 'petitrire', surpris: 'hoquet', fache: 'grr', triste: 'sanglot', peur: 'brr', amoureux: 'soupir', dort: 'ronfle', pleure: 'pleurer', degoute: 'beurk', fatigue: 'baille', malin: 'hop', machoire: 'machoire', rage: 'rage', bave: 'slurp', sonne: 'cuicui', explose: 'bouilloire', malade: 'gargouille', gele: 'dents', kawaii: 'scintille', hypno: 'hypno', blase: 'pfff', gene: 'goutteg', fontaine: 'pleurer', pierre: 'pierre' };
function bruitsBrique(b, it) { // [bruit, délai, volume, hauteur]
  const f = it && cfgOf(it.ref), h = timbre(f); switch (b.k) {
    case 'act': return { sauter: [['saut', .22, 1, h], ['atterrit', .76], ['saut', 1.02, .6, h * 1.1], ['atterrit', 1.44, .6]], danser: [0, 1, 2, 3, 4, 5].map(i => ['pas', .26 + i * .52, .9]), saluer: [['swish', .15], ['swish', .7], ['swish', 1.25]], tourner: [['fouet', .15, .8], ['fouet', .7, .8]], tomber: [['chute', 0, 1, h], ['patatras', .5]], trembler: [['dents', 0, .8], ['brr', .1, .8, h]], relever: [['hop', .35, .8, h]] }[b.act] || [];
    case 'expr': return BR_EXPR[b.v] ? [[BR_EXPR[b.v], .15, 1, h]] : []; case 'hold': return b.v ? [['pop', .1, .7], ...(BR_OBJ[b.v] ? [[BR_OBJ[b.v], .25, .8]] : [])] : [['pose', .15]];
    case 'pop': return b.v ? [['pop', 0], ['magie', .05, .45, 1.2]] : [['disparait', 0]]; case 'size': return [[b.v > 1 ? 'monte' : 'descend', 0]]; case 'fx': return { coeurs: [['magie', .1, .6]], etoiles: [['ding', .1, .7], ['chute', 0, .5, 1.3]], colere: [['grr', .1, 1, h]], idee: [['ding', .2]], notes: [['magie', .1, .4, .75]] }[b.v] || [];
    case 'ride': return b.v ? [[{ velo: 'sonvelo', tapis: 'magie', bateau: 'plouf' }[b.v] || (b.v.startsWith('avec:') || ['voiture', 'avion'].includes(b.v) ? 'portiere' : 'pose'), .2, .8]] : [['pose', .2]]; case 'cam': return b.net ? [['swish', 0, .5]] : [];
  } return [];
}
function bruitsPas(sc, V, B, mem, meteo) { // à chaque image : pas, roues et moteurs de ceux qui avancent
  for (const it of sc.items) {
    const st = V.m.get(it.uid), f = cfgOf(it.ref); if (!st?.vis || !(st.walk > .04)) { mem.delete(it.uid); continue; } const w = st.walk, v = clamp(st.s, .5, 1.6);
    if (f && st.ride && !VEHIC[st.ride]) continue; const eng = f ? VEHIC[st.ride] ? { trottinette: 'roule', skate: 'roule' }[st.ride] || st.ride : { fauteuil: 'fauteuil' }[f.move] : { voiture: 'voiture', fusee: 'fusee' }[it.ref.id]; if (eng) { B.moteur(eng, w, .8 + w * .4); continue; }
    if (f?.move === 'flotte') { B.moteur('tapis', w * .35, .8); continue; } if (!f && it.ref.k !== 'i') continue; const n = Math.floor((st.wp + (f?.move === 'vole' ? 0 : .3)) / Math.PI), a = mem.get(it.uid); mem.set(it.uid, n); if (a == null || a === n) continue;
    B.joue(f?.move === 'vole' ? 'aile' : f?.out === 'robot' ? 'metal' : ['pluie', 'orage'].includes(meteo) && SOLS[sc.bg.k] ? 'flaque' : SOLS[sc.bg.k] || 'pas', 0, (st.run ? .95 : .7) * v, (n & 1 ? 1 : 1.12) * (f ? 1.25 - (f.size || 1) * .25 : 1));
  } B.fin();
}

/* ---------- Émotions des voix ---------- */
/* p, r, v : hauteur, vitesse et volume de la voix de synthèse ; avant : petit bruit de bouche avant de parler */
const EMO = {
  normal: { n: 'Normal', x: 'content', p: 1, r: 1, v: .85, var: .07 }, joie: { n: 'Joyeux', x: 'rire', p: 1.17, r: 1.1, v: .95, var: .13, avant: 'petitrire', dur: .5 }, colere: { n: 'En colère', x: 'fache', p: .72, r: 1.12, v: 1, var: .1, avant: 'grr', dur: .5, fort: 1 }, surprise: { n: 'Surpris', x: 'surpris', p: 1.32, r: 1.04, v: 1, var: .16, avant: 'hoquet', dur: .32, monte: 1 },
  kawaii: { n: 'Kawaii', x: 'kawaii', p: 1.42, r: 1.06, v: .9, var: .12, avant: 'scintille', dur: .5, monte: 1 }, blase: { n: 'Blasé', x: 'blase', p: .82, r: .8, v: .75, var: 0, avant: 'pfff', dur: .75, baisse: 1 }, hypno: { n: 'Hypnotisé', x: 'hypno', p: .9, r: .62, v: .75, var: 0, avant: 'hypno', dur: 1 }, gene: { n: 'Gêné', x: 'gene', p: 1.14, r: 1.02, v: .7, var: .16, avant: 'goutteg', dur: .45, hache: 1 },
  rage: { n: 'Enragé', x: 'rage', p: .55, r: 1.18, v: 1, var: .2, avant: 'rage', dur: .95, fort: 1, hache: 1 },
  rigole: { n: 'Il rigole', x: 'rire', p: 1.22, r: 1.16, v: 1, var: .2, avant: 'rire', dur: .95, entre: 1 }, tendre: { n: 'Tendre', x: 'amoureux', p: 1.05, r: .84, v: .7, var: .08, avant: 'soupir', dur: .5 }, moqueur: { n: 'Moqueur', x: 'malin', p: 1.12, r: .9, v: .9, var: .26, avant: 'nananere', dur: .75 }, degoute: { n: 'Dégoûté', x: 'degoute', p: .84, r: .86, v: .9, var: .15, avant: 'beurk', dur: .6, baisse: 1 },
  pleure: { n: 'Il pleure', x: 'pleure', p: 1.2, r: .78, v: .85, var: .18, avant: 'pleurer', dur: 1.25, hache: 1, baisse: 1 }, timide: { n: 'Timide', x: 'timide', p: 1.18, r: .88, v: .5, var: .05 }, fatigue: { n: 'Fatigué', x: 'fatigue', p: .74, r: .66, v: .6, var: .05, avant: 'baille', dur: 1.1, baisse: 1 },
  cri: { n: 'Il crie', x: 'rire', p: 1.24, r: .86, v: 1, var: .05, fort: 1 }, chuchote: { n: 'Il chuchote', x: 'content', p: .82, r: .82, v: .32, var: .03 }, peur: { n: 'Il a peur', x: 'peur', p: 1.3, r: 1.14, v: .7, var: .16, avant: 'brr', dur: .5, hache: 1 }, triste: { n: 'Triste', x: 'triste', p: .8, r: .74, v: .65, var: .04, avant: 'sanglot', dur: .72, baisse: 1 },
};
/* la phrase est coupée en morceaux dits chacun à sa hauteur : c'est ce qui casse le ton monotone */
function phraser(texte, emo) {
  const E = EMO[emo] || EMO.normal; let L = String(texte).replace(/\s+/g, ' ').trim().match(/[^.!?…;:,]+[.!?…;:,]*\s*/g) || [String(texte)]; const M = []; for (const s of L) { const d = M[M.length - 1]; if (d && (d.length < 9 || s.trim().length < 4)) M[M.length - 1] = d + s; else M.push(s); } L = M;
  if (E.hache) L = L.flatMap(s => { const m = s.trim().split(' '), o = []; while (m.length) o.push(m.splice(0, m.length > 5 ? 3 : m.length).join(' ')); return o; }); if (L.length > 14) L = [L.join('')];
  return L.map((s, i) => { let t = s.trim(); const q = /\?/.test(t), z = L.length > 1 ? i / (L.length - 1) : .5; if (E.fort || E.monte) t = t.replace(/[.,;:…]*$/, q ? '' : ' !'); return { t, p: E.p * (1 + [.5, -.6, 1, -.2, -1][i % 5] * E.var) * (q ? 1.1 : 1) * (E.monte ? 1 + z * .12 : 1) * (E.baisse ? 1 - z * .12 : 1), r: E.r * (1 + [0, .6, -.5, .3][i % 4] * E.var * .6), v: E.v }; });
}
const dureeDite = (t, v, emo) => { const E = EMO[emo] || EMO.normal; return dureeTexte(t, clamp(v.rate * E.r, .3, 2)); };
/* voix enregistrée : même idée, avec de vrais effets sur le son */
const V_RATE = { rage: .88, kawaii: 1.16, blase: .95, hypno: .82, gene: 1.04, joie: 1.07, colere: .95, surprise: 1.1, cri: 1.04, peur: 1.06, triste: .91, rigole: 1.1, tendre: .96, moqueur: 1.08, degoute: .94, pleure: 1.03, timide: 1.05, fatigue: .87 };
function direEnregistre(s, emo, dests) {
  const n = AC.createBufferSource(), g = AC.createGain(), k = V_RATE[emo] || 1, t = AC.currentTime, d = s.buf.duration / k; n.buffer = s.buf; n.playbackRate.value = k; let b = n; const pose = (type, f, gain, Q) => { const q = AC.createBiquadFilter(); q.type = type; q.frequency.value = f; if (gain != null) q.gain.value = gain; if (Q) q.Q.value = Q; b.connect(q); b = q; };
  const sature = a => { const w = AC.createWaveShaper(), c = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 256 - 1; c[i] = Math.tanh(x * a) / Math.tanh(a); } w.curve = c; b.connect(w); b = w; };
  if (emo === 'colere' || emo === 'rage') { sature(3.2); pose('lowshelf', 260, 4); g.gain.value = .55; } if (emo === 'cri') { sature(2.2); pose('peaking', 2400, 6, 1); g.gain.value = .75; const e = AC.createDelay(1), eg = AC.createGain(); e.delayTime.value = .16; eg.gain.value = .25; g.connect(e); e.connect(eg); dests.forEach(x => eg.connect(x)); }
  if (emo === 'surprise') n.playbackRate.linearRampToValueAtTime(k * 1.07, t + d); if (emo === 'triste' || emo === 'fatigue') { n.playbackRate.linearRampToValueAtTime(k * .96, t + d); pose('lowpass', 2600); g.gain.value = .85; }
  if (emo === 'peur' || emo === 'pleure') { const e = AC.createDelay(.1), l = AC.createOscillator(), a = AC.createGain(); e.delayTime.value = .02; l.frequency.value = 7.5; a.gain.value = emo === 'pleure' ? .0026 : .0016; l.connect(a); a.connect(e.delayTime); l.start(t); l.stop(t + d + .2); b.connect(e); b = e; }
  if (emo === 'timide') { pose('highpass', 260); g.gain.value = .65; } if (emo === 'moqueur') n.playbackRate.setValueCurveAtTime(Float32Array.from({ length: 24 }, (_, i) => k * (1 + Math.sin(i * 1.3) * .05)), t + .01, d);
  if (emo === 'chuchote') { pose('highpass', 950); pose('highpass', 700); g.gain.value = .6; const x = AC.createBufferSource(), q = AC.createBiquadFilter(), e = AC.createGain(); x.buffer = bruit(); x.loop = true; q.type = 'bandpass'; q.frequency.value = 2300; q.Q.value = .7; const c = Float32Array.from(s.env.length > 1 ? s.env : [0, 0], v => v * .2); e.gain.value = 0; e.gain.setValueCurveAtTime(c, t + .01, Math.max(.05, d)); x.connect(q); q.connect(e); dests.forEach(y => e.connect(y)); x.start(t); x.stop(t + d); }
  b.connect(g); dests.forEach(x => g.connect(x)); n.start(); n.k = k; n.d = d; return n;
}
