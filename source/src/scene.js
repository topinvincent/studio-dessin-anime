/* ===== Mise en scène : lumière, profondeur, chocs et accessoires des actions ===== */
/* chaque lumière : mul = teinte du décor (haut, milieu, bas), astre = halo, bord = liseré sur les personnages, voile = ombre sur eux */
const LUMS = {
  normal: { n: 'Normale', astre: ['255,250,220', .2], bord: ['#fff6d6', .5] },
  matin: { n: 'Petit matin', mul: ['#c9d8ff', '#ffe6d8', '#f6e2c4'], astre: ['255,244,205', .75], bord: ['#fff3c4', .85], voile: ['#ffb98a', .07] },
  soir: { n: 'Coucher de soleil', mul: ['#b48ae0', '#ffc2a4', '#d88f98'], astre: ['255,205,130', .95], bord: ['#ffe2a0', .95], voile: ['#7a3a8a', .16] },
  drame: { n: 'Suspense', mul: ['#4a4f8c', '#6a74b0', '#5a5a92'], astre: ['170,200,255', .3], bord: ['#bcd4ff', .9], voile: ['#2a2260', .34], coins: .62 },
  reve: { n: 'Rêve', mul: ['#e3c4ff', '#ffd6ee', '#ffe9d6'], astre: ['255,225,250', .85], bord: ['#ffffff', .9], voile: ['#ff9ad0', .08], bulles: 1 },
  feu: { n: 'Feu de camp', mul: ['#4b4380', '#a06a8c', '#ffae70'], astre: ['255,150,70', .75, 640, 690], bord: ['#ffb45c', .95], voile: ['#4a2050', .24], coins: .5, braises: 1 },
};
const toilesFx = new Map(), toileFx = (nom, w, h) => { let v = toilesFx.get(nom); if (!v) toilesFx.set(nom, v = document.createElement('canvas')); if (v.width !== w || v.height !== h) { v.width = w; v.height = h; } const x = v.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, w, h); return x; };
/* si l'appareil peine, on garde les couleurs mais on enlève les effets coûteux */
const souffleEcran = { lent: 0, leger: false, avant: 0, mesure(n) { const d = n - this.avant; this.avant = n; if (d <= 0 || d > 400) return; this.lent = this.lent * .96 + d * .04; if (this.lent > 42) this.leger = true; } };
const astreDe = (L, bg, nuit) => { const [col, a, x, y] = L.astre; return { col, a: a * (DEDANS.includes(bg.k) ? .55 : nuit > .5 && !x ? .35 : 1), x: x ?? 1130, y: y ?? 170 }; };
function eclairerFond(c, l, k, bg, nuit, t) {
  const L = LUMS[l] || LUMS.normal; if (k <= 0 || bg.k === 'img' && l === 'normal') return; c.save(); const X = -W, w = W * 3;
  if (L.mul) { c.globalAlpha = k; c.globalCompositeOperation = 'multiply'; const g = c.createLinearGradient(0, 0, 0, H); L.mul.forEach((v, i) => g.addColorStop(i / 2, v)); c.fillStyle = g; c.fillRect(X, -H, w, H * 3); }
  const A = astreDe(L, bg, nuit), v = L.braises ? .85 + .15 * Math.sin(t * 9) * Math.sin(t * 5.3) : 1; c.globalAlpha = k; c.globalCompositeOperation = 'screen'; const g = c.createRadialGradient(A.x, A.y, 0, A.x, A.y, 760); for (const [p, q] of [[0, 1], [.12, .72], [.45, .28], [1, 0]]) g.addColorStop(p, `rgba(${A.col},${A.a * q * v})`); c.fillStyle = g; c.fillRect(X, -H, w, H * 3); c.restore();
}
/* pose le groupe de personnages avec un liseré du côté de la lumière */
function poserGroupe(c, x, l, k, bg, nuit, z) {
  const g = x.canvas, w = g.width, h = g.height, L = LUMS[l] || LUMS.normal, e = Math.max(1.5, w / W * 2.3 * Math.sqrt(z)), bas = !!L.braises; c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  const y = toileFx('bord', w, h); y.drawImage(g, 0, 0); y.globalCompositeOperation = 'destination-out'; y.drawImage(g, bas ? 0 : -e * 1.5, bas ? -e * 1.7 : e); y.globalCompositeOperation = 'source-in'; y.fillStyle = nuit > .5 && l === 'normal' ? '#c4d4ff' : L.bord[0]; y.fillRect(0, 0, w, h);
  if (L.voile) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = L.voile[1] * k; x.fillStyle = L.voile[0]; x.fillRect(0, 0, w, h); }
  c.drawImage(g, 0, 0); c.globalAlpha = L.bord[1] * k; c.drawImage(y.canvas, 0, 0); c.restore();
}
/* flou : on dessine tout petit puis on agrandit, ce que tous les iPad savent faire vite */
function flouter(c, nom, a, peindreLa, n = 256) {
  const M = c.getTransform(), cw = c.canvas.width, ch = c.canvas.height, h = Math.round(n * ch / cw), x = toileFx(nom, n, h), k = n / cw; x.imageSmoothingQuality = 'high'; x.setTransform(M.a * k, M.b * k, M.c * k, M.d * k, M.e * k, M.f * k); x.lineJoin = 'round'; peindreLa(x);
  const m = toileFx(nom + '2', n * 2.5 | 0, h * 2.5 | 0); m.imageSmoothingQuality = 'high'; m.drawImage(x.canvas, 0, 0, m.canvas.width, m.canvas.height); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = a; c.imageSmoothingQuality = 'high'; c.drawImage(m.canvas, 0, 0, cw, ch); c.restore();
}
/* premier plan flou, tout près de la caméra */
const DEVANT = { prairie: ['#3f7d3a', '#ffd86a', 0], foret: ['#1f5a40', '#ff9ab0', 0], chateau: ['#3a7a44', '#ff9ab0', 0], nuit: ['#1c2f55', '#8fb6ff', 0], plage: ['#7d9a4a', '#fff0c0', 0], desert: ['#8a8a48', '#ff9a6a', 0], route: ['#4a8a48', '#ffd86a', 0], neige: ['#dfe9fb', '', 1], mer: ['#1b6f78', '', 2] };
let herbePrete = null;
function premierPlan(c, bg, t, cam, nuit) {
  const d = DEVANT[bg.k]; if (!d) return; const k = bg.k + (nuit > .5 ? 'n' : '');
  if (herbePrete?.k !== k) {
    const v = document.createElement('canvas'), x = v.getContext('2d'), r = rng(31), n = 460; v.width = n; v.height = 60; x.scale(n / 1840, 60 / 240); x.fillStyle = nuit > .5 ? mixe(d[0], '#141c4a', .55) : d[0];
    if (d[2] === 1) for (let i = 0; i < 12; i++) { x.beginPath(); x.ellipse(i * 165, 262, 150, 60 + r() * 60, 0, 0, TAU); x.fill(); } else for (let i = 0; i < 40; i++) { const X = i * 46 + r() * 30, l = (d[2] ? 130 : 95) * (.55 + r() * .8), b = r() * 60 - 24; x.beginPath(); x.moveTo(X - 17, 250); x.quadraticCurveTo(X - 6, 250 - l * .5, X + b, 250 - l); x.quadraticCurveTo(X + 15, 250 - l * .4, X + 17, 250); x.fill(); if (d[1] && i % 6 === 2) { x.save(); x.fillStyle = nuit > .5 ? mixe(d[1], '#141c4a', .4) : d[1]; x.beginPath(); x.arc(X + b, 250 - l, 19, 0, TAU); x.fill(); x.restore(); } }
    herbePrete = { k, v };
  }
  const z = 1 + (cam.z - 1) * 1.7, X = (W / 2 - cam.x) * z * 1.25 + W / 2, Y = H / 2 + (H / 2 + 6 + (H / 2 - cam.y)) * z; if (Y - 240 * z > H) return; c.save(); c.imageSmoothingQuality = 'high'; c.globalAlpha = .92; c.transform(1, 0, Math.sin(t * 1.3) * .035, 1, 0, 0); c.drawImage(herbePrete.v, X - 920 * z, Y - 196 * z, 1840 * z, 240 * z); c.restore();
}
/* ce qui flotte dans l'air, puis les coins sombres */
function airDuPlan(c, l, k, t) {
  const L = LUMS[l] || LUMS.normal; if (k <= 0) return; c.save();
  if (L.bulles || L.braises) for (let i = 0; i < 22; i++) { const q = (t * (.05 + i % 4 * .018) + i * .137) % 1, x = (i * 149 + Math.sin(t * .8 + i) * 40) % W, y = H * (1.05 - q * 1.1), r = L.braises ? 3 + i % 3 : 7 + i % 5 * 5; c.globalAlpha = k * Math.sin(q * Math.PI) * (L.braises ? .95 : .34); c.fillStyle = L.braises ? '#ffc070' : i % 2 ? '#fff' : '#ffd6f2'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  if (L.coins) { c.globalAlpha = k * L.coins; const g = c.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 780); g.addColorStop(0, 'rgba(12,8,40,0)'); g.addColorStop(1, 'rgba(12,8,40,1)'); c.fillStyle = g; c.fillRect(0, 0, W, H); } c.restore();
}
/* traits de choc autour de l'image */
function traitsDeChoc(c, te) { const D = .5; if (te > D) return; c.save(); c.globalAlpha = 1 - te / D; c.fillStyle = '#fffbe8'; const n = Math.floor(te * 12); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU + n * .17, r = 440 + (i * 53 + n * 31) % 9 * 16; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r * .62); for (const s of [-.03, .03]) c.lineTo(W / 2 + Math.cos(a + s) * 1000, H / 2 + Math.sin(a + s) * 800); c.fill(); } c.restore(); }
const bandesCine = c => { c.fillStyle = '#0b0c14'; c.fillRect(-2, -2, W + 4, 50); c.fillRect(-2, H - 48, W + 4, 50); };

/* ---------- Les accessoires des actions : lit, bulles, notes, étoile du coup ---------- */
const REPAS = ['burger', 'pizza', 'glace', 'pomme', 'gateau'].filter(k => OBJETS[k]);
const note = (c, x, y, s, r, col) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); c.fillStyle = col; c.strokeStyle = ENCRE; c.lineWidth = 4; c.lineJoin = 'round'; const n = new Path2D(); n.ellipse(0, 0, 11, 8, -.3, 0, TAU); n.rect(7, -36, 4, 36); n.moveTo(7, -36); n.quadraticCurveTo(28, -30, 24, -12); n.quadraticCurveTo(20, -22, 7, -24); n.closePath(); c.stroke(n); c.fill(n); c.restore(); };
const cerne = (c, col) => { c.fillStyle = col; c.strokeStyle = ENCRE; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(); c.fill(); };
/* repère : les pieds du personnage, vers la droite = devant lui ; k : temps, h : sa hauteur */
function accessoire(c, act, ap, k, h, devant, dir) {
  c.save(); const q = h / 230;
  if (act === 'dormir') {
    const e = ap.e; c.scale(q * (.6 + .4 * e), q * e); if (!devant) { rrPath(c, -196, -118, 30, 118, 10); cerne(c, '#a8623e'); rrPath(c, 158, -84, 26, 84, 10); cerne(c, '#a8623e'); rrPath(c, -186, -42, 356, 30, 8); cerne(c, '#8a4a30'); rrPath(c, -178, -62, 340, 34, 14); cerne(c, '#fff7ea'); rrPath(c, -166, -100, 112, 46, 22); cerne(c, '#ffffff'); }
    else { const b = Math.sin(k * 2.2) * 4; c.save(); c.translate(0, -22); c.scale(1.06, 1.26); c.translate(0, 22); c.beginPath(); c.moveTo(6, -120 - b); c.bezierCurveTo(50, -142 - b, 110, -122 - b, 150, -106); c.quadraticCurveTo(172, -96, 170, -22); c.lineTo(-8, -22); c.quadraticCurveTo(-16, -84, 6, -120 - b); c.closePath(); cerne(c, '#4a7ae0'); c.save(); c.clip(); c.beginPath(); c.moveTo(6, -120 - b); c.quadraticCurveTo(-14, -84, -8, -22); c.lineTo(22, -22); c.quadraticCurveTo(14, -84, 34, -132 - b); c.closePath(); c.fillStyle = '#dfe9ff'; c.fill(); c.restore(); for (let i = 0; i < 6; i++) star(c, 54 + i % 3 * 42, -92 + (i / 3 | 0) * 40 + i % 2 * 8, 9, '#ffd84a', 0, i); c.restore(); c.fillStyle = '#fff'; c.strokeStyle = '#4a5ab0'; c.lineWidth = 6; for (let i = 0; i < 3; i++) { const u = (k * .45 + i / 3) % 1; c.save(); c.globalAlpha = Math.sin(u * Math.PI); c.translate(-64 + u * 70, -150 - u * 90); c.scale(dir, 1); c.font = `900 ${22 + u * 34}px ui-rounded,"Arial Rounded MT Bold","Trebuchet MS",sans-serif`; c.strokeText('Z', 0, 0); c.fillText('Z', 0, 0); c.restore(); } }
  }
  if (act === 'nager' && devant) { c.scale(q, q); for (let i = 0; i < 9; i++) { const u = (k * .8 + i / 9) % 1, r = 4 + i % 4 * 3; c.globalAlpha = Math.sin(u * Math.PI) * ap.e; c.beginPath(); c.arc(134 + Math.sin(i * 2.3) * 22 - u * 50, -120 - u * 120, r, 0, TAU); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); } c.globalAlpha = .8 * ap.e; c.strokeStyle = '#e4f7ff'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const u = (k * 1.4 + i / 3) % 1; c.beginPath(); c.moveTo(-120 - u * 60, -60 + i * 18); c.quadraticCurveTo(-140 - u * 60, -70 + i * 18, -164 - u * 60, -58 + i * 18); c.stroke(); } }
  if (act === 'musique' && devant) { c.scale(q, q); const C = ['#ff7ab0', '#ffd84a', '#7ae0ff', '#a8ff9a', '#ffffff']; for (let i = 0; i < 5; i++) { const u = (k * .42 + i / 5) % 1, s = i % 2 ? 1 : -1; c.save(); c.globalAlpha = Math.sin(u * Math.PI) * ap.e; c.translate(s * (72 + u * 46 + Math.sin(k * 3 + i) * 8), -130 - u * 130); c.scale(dir, 1); note(c, 0, 0, .8 + u * .5, Math.sin(k * 4 + i) * .25, C[i]); c.restore(); } }
  if (act === 'manger' && devant && ap.miettes) { c.scale(q, q); for (let i = 0; i < 6; i++) { const u = clamp(ap.miettes, 0, 1); c.globalAlpha = 1 - u; c.beginPath(); c.arc(34 + (i - 2.5) * 9 * (1 + u * 2), -112 + u * u * 90 - i % 3 * 6, 4.5, 0, TAU); c.fillStyle = '#e8a95b'; c.fill(); c.strokeStyle = ENCRE; c.lineWidth = 2; c.stroke(); } }
  if (act === 'karate' && devant && ap.coup != null && ap.coup < .3) { c.scale(q, q); const u = ap.coup / .3, [X, Y] = ap.cible, R = 20 + 24 * Math.min(1, u * 3); c.globalAlpha = u < .6 ? 1 : (1 - u) / .4; c.translate(X, Y); c.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + u * .3, r = i % 2 ? R * .5 : R; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); cerne(c, '#fff8d0'); c.strokeStyle = '#ff9a3c'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * R * 1.15, Math.sin(a) * R * 1.15); c.lineTo(Math.cos(a) * R * (1.35 + u * .5), Math.sin(a) * R * (1.35 + u * .5)); c.stroke(); } }
  c.restore();
}
/* ce que l'action change dans l'allure : casque sur les oreilles, fauteuil laissé près du lit ou au bord de l'eau */
function allure(f, act) { if (f.dessin) return f; if (act === 'musique') return { ...f, acc: [...(f.acc || []).filter(a => a !== 'casque'), 'casque'], casqueC: '#ffc83d' }; if ((act === 'dormir' || act === 'nager')) return { ...f, move: f.move === 'fauteuil' ? 'marche' : f.move, acc: (f.acc || []).filter(a => a !== 'sac' && a !== 'cape' || act === 'nager' && a === 'cape') }; return f; }

/* ---------- Suites de plans toutes prêtes ---------- */
/* a : le personnage choisi, b : un autre (ou rien) ; chaque ligne est un moment, joué d'un bloc */
const SUITES = {
  surprise: { n: 'Surprise', e: 'surpris', t: 'Il découvre quelque chose', f: (a, b) => [[{ k: 'cam', plan: 'moyen', uid: a }], [{ k: 'cam', plan: 'gros', uid: a, net: true }], [{ k: 'expr', uid: a, v: 'surpris' }, 'choc'], [{ k: 'attend', s: 1 }], [{ k: 'cam', plan: 'dos', uid: null, net: true }, { k: 'lum', v: 'soir' }], [{ k: 'attend', s: 2 }], [{ k: 'cam', plan: b ? 'groupe' : 'large', uid: null, net: true }], [{ k: 'expr', uid: a, v: 'rire' }, ...(b ? [{ k: 'expr', uid: b, v: 'rire' }] : [])]] },
  poursuite: { n: 'Poursuite', deux: 1, dehors: 1, e: 'peur', t: 'Vite, il le rattrape !', f: (a, b) => [[{ k: 'cam', plan: 'groupe', uid: null }], [{ k: 'expr', uid: b, v: 'fache' }], [{ k: 'expr', uid: a, v: 'surpris' }], [{ k: 'defile', v: 'court', dir: 1 }], [{ k: 'attend', s: 2 }], [{ k: 'cam', plan: 'gros', uid: a, net: true }, { k: 'expr', uid: a, v: 'peur' }], [{ k: 'attend', s: 1 }], [{ k: 'cam', plan: 'gros', uid: b, net: true }], [{ k: 'attend', s: 1 }], [{ k: 'cam', plan: 'large', uid: null, net: true }], [{ k: 'attend', s: 2 }], [{ k: 'defile', v: 'stop' }], [{ k: 'expr', uid: a, v: 'rire' }, { k: 'expr', uid: b, v: 'rire' }]] },
  dispute: { n: 'Dispute', deux: 1, face: 1, e: 'fache', t: 'Chacun son tour, face à face', f: (a, b) => [[{ k: 'cam', plan: 'groupe', uid: null }], [{ k: 'expr', uid: a, v: 'fache' }], [{ k: 'cam', plan: 'epaule', uid: a, net: true }], [{ k: 'attend', s: 1 }], [{ k: 'cam', plan: 'epaule', uid: b, net: true }], [{ k: 'expr', uid: b, v: 'fache' }], [{ k: 'attend', s: 1 }], [{ k: 'cam', plan: 'gros', uid: a, net: true }, { k: 'expr', uid: a, v: 'rage' }], [{ k: 'attend', s: 1 }], [{ k: 'cam', plan: 'gros', uid: b, net: true }], [{ k: 'expr', uid: b, v: 'triste' }], [{ k: 'attend', s: 1 }], [{ k: 'cam', plan: 'large', uid: null }]] },
  combat: { n: 'Karaté', deux: 1, face: 1, e: 'malin', t: 'Un duel pour rire', f: (a, b) => [[{ k: 'cam', plan: 'gros', uid: a }, { k: 'expr', uid: a, v: 'malin' }], [{ k: 'cam', plan: 'gros', uid: b, net: true }, { k: 'expr', uid: b, v: 'fache' }], [{ k: 'cam', plan: 'groupe', uid: null, net: true }], [{ k: 'act', uid: a, act: 'karate' }], [{ k: 'act', uid: b, act: 'karate' }], [{ k: 'act', uid: a, act: 'karate' }, { k: 'act', uid: b, act: 'karate' }], [{ k: 'cam', plan: 'large', uid: null }], [{ k: 'expr', uid: a, v: 'rire' }, { k: 'expr', uid: b, v: 'rire' }]] },
  suspense: { n: 'Suspense', e: 'peur', t: "Il y a quelqu'un ?", f: a => [[{ k: 'lum', v: 'drame' }, { k: 'cam', plan: 'moyen', uid: a }], [{ k: 'attend', s: 1 }], [{ k: 'cam', plan: 'gros', uid: a }, { k: 'expr', uid: a, v: 'peur' }], [{ k: 'act', uid: a, act: 'trembler' }], [{ k: 'cam', plan: 'dos', uid: null, net: true }], [{ k: 'attend', s: 2 }], [{ k: 'cam', plan: 'gros', uid: a, net: true }, { k: 'expr', uid: a, v: 'surpris' }, 'choc'], [{ k: 'attend', s: 1 }]] },
  fin: { n: 'Fin heureuse', e: 'rire', t: 'Au soleil couchant', f: (a, b) => [[{ k: 'lum', v: 'soir' }, { k: 'cam', plan: b ? 'groupe' : 'moyen', uid: b ? null : a }], [{ k: 'expr', uid: a, v: 'rire' }, ...(b ? [{ k: 'expr', uid: b, v: 'rire' }] : [])], [{ k: 'act', uid: a, act: 'danser' }, ...(b ? [{ k: 'act', uid: b, act: 'danser' }] : []), 'bravo'], [{ k: 'cam', plan: 'dos', uid: null, net: true }], [{ k: 'attend', s: 4 }]] },
};
