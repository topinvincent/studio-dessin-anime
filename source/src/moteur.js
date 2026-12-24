/* ===== Moteur : une scène = un décor + des personnages + des briques jouées dans l'ordre ===== */
/* un personnage fourni peut être nommé et modifié : sa version à lui est gardée sous « p_ » */
const cfgP = id => chars.get('p_' + id)?.cfg || PERSOS[id] || PERSOS.lili;
const cfgOf = ref => ref.k === 'p' ? cfgP(ref.id) : ref.k === 'c' ? (chars.get(ref.id)?.cfg || PERSOS.lili) : null;
const leNom = it => (it.ref.k === 'c' || it.ref.k === 'p') && !cfgOf(it.ref).name ? 'ton personnage' : nomDe(it); // dans une phrase
const nomDe = it => it.ref.k === 'c' || it.ref.k === 'p' ? cfgOf(it.ref).name || 'Sans nom' : it.ref.k === 'o' ? OBJETS[it.ref.id]?.name || 'Objet' : it.ref.k === 't' ? 'Titre' : [...dessins.values()].find(d => d.a === it.ref.a)?.name || 'Mon dessin';
const measure = document.createElement('canvas').getContext('2d');
const TFONT = '900 84px ui-rounded,"Arial Rounded MT Bold","Trebuchet MS",sans-serif';
const bgKey = s => s.bg.k + (s.bg.a || '');
const itemIn = (sc, id) => sc && sc.items.find(i => i.uid === id);
const CIEL = ['soleil', 'nuage', 'etoile'];
function boxOf(it, st) {
  const f = cfgOf(it.ref); if (f && st?.ride && VEHIC[st.ride]) return VEHIC[st.ride];
  if (f) { const s = f.size || 1, M = mesures(f); return { w: Math.max(M.w, f.move === 'fauteuil' ? 150 : 118) * s, h: (M.haut + 4) * s }; }
  if (it.ref.k === 'o') return OBJETS[it.ref.id] || { w: 100, h: 100 };
  if (it.ref.k === 't') { measure.font = TFONT; return { w: measure.measureText(it.ref.text || ' ').width + 30, h: 110 }; }
  const im = imgOf(it.ref.a); return { w: im ? 240 * im.width / im.height : 200, h: 240 };
}
/* ---------- État de la scène ---------- */
const VIT = { marche: 330, court: 720 }, DEFIL = { marche: 250, court: 640 };
function etat0(sc) {
  const m = new Map(); for (const i of sc.items) { const b = sc.bricks.find(b => b.uid === i.uid && ['entre', 'pop'].includes(b.k)); m.set(i.uid, { uid: i.uid, x: i.x, y: i.y, s: i.s, flip: !!i.flip, expr: i.expr || 'content', hold: i.hold, fx: i.fx, ride: i.ride, vis: !(b && (b.k === 'entre' || b.v)), rot: 0, a: 1, walk: 0, wp: 0 }); }
  return { m, cam: { plan: 'large' }, meteo: sc.meteo === 'nuit' ? 'beau' : sc.meteo || 'beau', nuit: sc.nuit ? 1 : 0, nuitB: sc.meteo === 'nuit' ? 1 : 0, def: null, off: 0, lum: LUMS[sc.lum] ? sc.lum : 'normal' };
}
const copie = S => { const m = new Map(); for (const [k, v] of S.m) m.set(k, { ...v }); return { ...S, m }; };
function chauffeur(S, st) { const u = st.ride?.startsWith?.('avec:') && st.ride.slice(5), d = u && S.m.get(u); return d && d.vis && VEHIC[d.ride]?.places.length > 1 ? d : null; }
function chemin(b, st) { // points, recalés sur le vrai départ
  const a = [st.x, st.y], z = [b.x, b.y]; if (!b.path || b.path.length < 3) return [a, z]; const n = b.path.length - 1, p0 = b.path[0], pn = b.path[n];
  return b.path.map((p, i) => { const k = i / n; return [p[0] + (a[0] - p0[0]) * (1 - k) + (z[0] - pn[0]) * k, p[1] + (a[1] - p0[1]) * (1 - k) + (z[1] - pn[1]) * k]; });
}
function longueurs(p) { const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return L; }
const cote = b => b.cote === 'd' ? W + 190 : -190;
function dureeB(b, S) {
  const st = b.uid && S.m.get(b.uid), v = st?.ride && VEHIC[st.ride] ? 520 : VIT[b.v] || 330;
  if (b.k === 'aller') { if (!st) return .1; const L = longueurs(chemin(b, st)); return clamp(L[L.length - 1] / v, .5, 9) + (st.rot ? .7 : 0); }
  if (b.k === 'entre' || b.k === 'sort') return st ? clamp(Math.abs(st.x - cote(b)) / v, .8, 6) + (st.rot ? .7 : 0) : .1;
  if (b.k === 'act') return ACTS[b.act]?.[1] || 1; if (b.k === 'attend') return b.s || 1;
  return { expr: .45, hold: .4, fx: .9, ride: .7, pop: .6, size: .8, cam: b.net ? .08 : 1.1, meteo: 1, defile: 1, lum: 1.2 }[b.k] || .5;
}
/* applique le résultat d'une brique terminée */
function appliquer(S, b, off = false) {
  const st = b.uid && S.m.get(b.uid);
  if (b.k === 'cam') S.cam = { plan: b.plan, uid: b.uid }; if (b.k === 'lum') S.lum = b.v; if (b.k === 'meteo') Object.assign(S, meteoSuit(S, b.v)); if (b.k === 'defile') S.def = b.v === 'stop' ? null : { v: b.v, dir: b.dir || 1 };
  if (!st) return; const w = st.wp;
  if (b.k === 'aller') { const p = chemin(b, st), L = longueurs(p), dx = b.x - p[Math.max(0, p.length - 4)][0]; if (Math.abs(dx) > 12) st.flip = dx < 0; st.wp = w + L[L.length - 1] / foulee(st, b.v === 'court'); st.x = b.x; st.y = b.y; st.rot = 0; descendre(S, st); }
  if (b.k === 'entre') { st.vis = true; st.flip = b.cote === 'd'; } if (b.k === 'sort') { st.vis = false; st.rot = 0; descendre(S, st); }
  if (b.k === 'pop') st.vis = !!b.v; if (b.k === 'expr') st.expr = b.v; if (b.k === 'hold') st.hold = b.v; if (b.k === 'fx') st.fx = b.v; if (b.k === 'size') st.s = clamp(st.s * b.v, .25, 4);
  if (b.k === 'act') { if (b.act === 'tomber') st.rot = 1.5; if (b.act === 'relever') st.rot = 0; }
  if (b.k === 'ride') { descendre(S, st); if (VEHIC[st.ride] && !b.v) for (const o of S.m.values()) if (o.ride === 'avec:' + st.uid) { o.x = st.x - 150 * st.s; o.y = st.y; o.ride = null; } st.ride = b.v || null; st.rot = 0; }
}
const foulee = (st, court) => (st.ride ? 20 : court ? 26 : 19) * st.s; // distance parcourue par pas
function descendre(S, st) { const d = chauffeur(S, st); if (d) { st.x = clamp(d.x - 170 * d.s, 60, W - 60); st.y = d.y; st.ride = null; } }
function etatApres(sc, n) { const S = etat0(sc); for (let i = 0; i < n && i < sc.bricks.length; i++) appliquer(S, sc.bricks[i]); return S; }
/* image intermédiaire d'une brique, à k secondes sur D */
function animer(V, S, b, k, D) {
  const st = b.uid && V.m.get(b.uid), q = clamp(k / D, 0, 1), e = ease(q);
  if (b.k === 'cam') { V.cam2 = { plan: b.plan, uid: b.uid }; V.camK = e; } if (b.k === 'lum') { V.lum2 = b.v; V.lumK = q; } if (b.k === 'meteo') { const n = meteoSuit(V, b.v); V.meteo2 = n.meteo; V.nuit2 = +nuitEn(n); V.meteoK = q; }
  if (!st) return; let relev = 0;
  if (['aller', 'entre', 'sort'].includes(b.k)) {
    if (st.rot) { relev = .7; st.rot *= 1 - ease(clamp(k / .7, 0, 1)); if (k < .7) return; } const r = ease2(clamp((k - relev) / (D - relev), 0, 1)); let p; const drv = chauffeur(S, st); if (drv) { st.x = drv.x - 170 * drv.s; st.y = drv.y; st.ride = null; }
    if (b.k === 'aller') p = chemin(b, st); else if (b.k === 'entre') { st.vis = true; p = [[cote(b), st.y], [st.x, st.y]]; } else p = [[st.x, st.y], [cote(b), st.y]];
    const L = longueurs(p), T = L[L.length - 1], d = r * T; let i = 1; while (i < L.length - 1 && L[i] < d) i++; const z = clamp((d - L[i - 1]) / (L[i] - L[i - 1] || 1), 0, 1); st.x = lerp(p[i - 1][0], p[i][0], z); st.y = lerp(p[i - 1][1], p[i][1], z);
    const dx = p[Math.min(i + 2, p.length - 1)][0] - p[Math.max(0, i - 3)][0]; if (Math.abs(dx) > 12) st.flip = dx < 0; st.walk = T > 4 ? Math.min(1, 8 * r + .1, 8 * (1 - r)) : 0; st.wp += d / foulee(st, b.v === 'court'); st.run = b.v === 'court';
    if (!st.ride) { const el = Math.max(0, 1 - (k - relev) / .22), fr = b.k !== 'aller' || T < 90 ? 0 : clamp(1 - (T - d) / (st.run ? 90 : 26), 0, 1); st.lean = el * -10 - fr * (st.run ? 30 : 8); st.sq = el * .05 + fr * (st.run ? .09 : .03); } // élan au départ, freinage à l'arrivée
  }
  if (b.k === 'act') { st.act = b.act; st.actT = k; if (b.act === 'tomber') st.rot = 0; if (b.act === 'relever') st.rot = (S.m.get(b.uid).rot || 0) * (1 - e); }
  if (b.k === 'pop') { st.vis = true; const z = b.v ? e : 1 - e; st.pop = Math.max(.02, z * (1 + Math.sin(z * Math.PI) * .15)); st.etinc = q; }
  if (b.k === 'size') st.s = lerp(st.s, clamp(st.s * b.v, .25, 4), e);
  if (['expr', 'hold', 'fx', 'ride'].includes(b.k) && q > .4) appliquer(V, b);
}
const ease2 = k => k < .12 ? k * k / .24 / .88 : k > .88 ? 1 - (1 - k) * (1 - k) / .24 / .88 : (k - .06) / .88;
/* le jeu des actions : élan, étirement, écrasement, comme dans un vrai dessin animé.
   dx, dy, rot, sx : déplacement de tout le personnage ; tour : angle du corps ; sq : écrasé (+) ou étiré (-) ; mains : position des mains */
const suite = (K, k) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] <= k) i++; const [a, x] = K[i], [b, y] = K[i + 1], q = clamp((k - a) / (b - a), 0, 1); return lerp(x, y, q * q * (3 - 2 * q)); };
function actPose(act, k, D) {
  const r = { dx: 0, dy: 0, rot: 0, sx: 1, sq: 0, tour: 0, tilt: 0, lean: 0, arms: null }; if (!act || k == null || k < 0) return r; const p = k / D; if (p >= 1) return r;
  if (act === 'danser') { const s = Math.sin(k * 6), e = Math.min(1, k * 3, (D - k) * 3), v = Math.sin(k * 6 + .9); r.dx = s * 16 * e; r.dy = -Math.abs(s) * 16 * e; r.rot = s * .05 * e; r.arms = [lerp(.3, 1.7 + v, e), lerp(.3, 1.7 - v, e)]; r.tour = Math.sin(k * 3) * 34 * e; r.lean = -s * 16 * e; r.tilt = s * 9 * e; r.sq = (Math.cos(k * 12) * .06 - .01) * e; r.expr = 'rire'; }
  if (act === 'sauter') {
    r.sq = suite([[0, 0], [.2, .17], [.3, -.13], [.5, -.05], [.72, -.1], [.8, .17], [.98, .14], [1.06, -.1], [1.22, -.04], [1.4, -.07], [1.47, .13], [1.65, -.03], [1.8, 0]], k); const v = (a, b, h) => k > a && k < b ? h * 4 * (k - a) * (b - k) / (b - a) ** 2 : 0; r.dy = -v(.26, .76, 135) - v(1.02, 1.44, 78);
    const h = suite([[0, .3], [.2, -.5], [.4, 2.6], [.7, 2.3], [.82, .7], [.98, .1], [1.15, 2.5], [1.4, 2.1], [1.5, .7], [1.8, .3]], k); r.arms = [h, h]; r.expr = 'rire'; }
  if (act === 'saluer') { const e = Math.min(1, p * 6, (1 - p) * 6); r.arms = [.32, lerp(.32, 2.5 + Math.sin(k * 11) * .35, e)]; r.tilt = -6 * e; r.sq = -.035 * e; r.tour = -12 * e; if (e > .5) r.expr = 'rire'; }
  if (act === 'tourner') { const q = suite([[0, 0], [.22, -.05], [1.45, 1.03], [1.8, 1]], k); r.tour = q * 720; r.sx = Math.cos(q * TAU * 2); if (Math.abs(r.sx) < .12) r.sx = .12 * (r.sx < 0 ? -1 : 1); const e = Math.min(1, k * 4, (D - k) * 4); r.arms = [lerp(.3, 1.35, e), lerp(.3, 1.35, e)]; r.expr = 'rire'; r.flot = 1.6 * e; }
  if (act === 'tomber') { const e = p < .5 ? (p / .5) ** 2 : 1, b = p > .5 ? Math.sin((p - .5) / .5 * Math.PI) : 0; r.rot = e * 1.5 - b * .12; r.dy = -b * 22; const h = 1.6 + (p < .5 ? Math.sin(k * 26) * .7 : 0); r.arms = [h, h]; r.expr = p < .6 ? 'surpris' : 'triste'; r.sq = p > .5 && p < .68 ? .07 : 0; }
  if (act === 'trembler') { r.dx = Math.sin(k * 55) * 4; r.mains = [[34, 52], [34, 58]]; r.expr = 'peur'; r.sq = .05; r.lean = -10; } 
  const ent = Math.min(1, k * 3.2, (D - k) * 3.2), en = ent * ent * (3 - 2 * ent); /* entrée et sortie en douceur */
  if (act === 'dormir') { r.e = en; r.rot = -1.46 * en; r.av = .5 * en; r.dy = -50 * en; r.arms = [.16, .16]; r.expr = k < .4 ? 'fatigue' : 'dort'; r.sansZ = 1; r.sq = Math.sin(k * 2.2) * .012 * en; }
  if (act === 'nager') { r.e = en; r.rot = 1.24 * en; r.av = -.5 * en; r.dy = (-62 + Math.sin(k * 3.4) * 12) * en; r.mains = [0, Math.PI].map(d => { const a = k * 5.2 + d; return [lerp(84, 74 + 52 * Math.abs(Math.sin(a)), en), lerp(120, -50 - 150 * Math.cos(a), en), 0, 0, 'ouv']; }); r.brasZ = -1; r.tilt = -34 * en; r.marche = .75 * en; r.wp = k * 10; r.expr = 'content'; r.flot = 1.4 * en; r.profil = 1; }
  if (act === 'musique') { r.e = en; const b = Math.sin(k * 7.4); r.dx = Math.sin(k * 3.7) * 9 * en; r.rot = Math.sin(k * 3.7) * .035 * en; r.tilt = b * 8 * en; r.lean = Math.sin(k * 3.7) * 12 * en; r.sq = Math.abs(Math.cos(k * 7.4)) * .05 * en; r.mains = [[92, 86 + b * 10, 0, 0, 'ouv'], [104, 34 - b * 16, 0, 0, 'ouv']]; r.expr = 'rire'; r.casque = 1; }
  if (act === 'manger') { const T = [.55, 1.35, 2.15], i = T.findIndex(x => k < x + .55), d = i < 0 ? 9 : k - T[i], e = i < 0 ? 0 : 1 - clamp(Math.abs(d - .12) / .3, 0, 1); r.mange = k < 2.6; r.brasZ = 1; r.mains = r.mange ? [[78, 104], [lerp(86, 34, e), lerp(56, 2, e), 60]] : [[60, 84], [40, 92, 60, 0, 'ouv']]; r.tilt = 7 * e; r.lean = 6 * e; r.mouth = k > 2.7 ? 0 : d > -.2 && d < .12 ? .9 : k > T[0] ? .16 + .2 * Math.abs(Math.sin(k * 13)) : 0; r.vm = r.mouth > .5 ? 'A' : 'M'; r.miettes = d > .1 && d < .55 ? (d - .1) / .45 : 0; r.expr = k > 2.5 ? 'rire' : 'content'; r.part = 1 - .24 * T.filter(x => k > x + .12).length; }
  if (act === 'karate') { const v = suite([[0, 0], [.26, -1], [.36, 1], [.56, .5], [.64, 1.05], [.82, 0], [1.05, -1.3], [1.18, 1.5], [1.6, 1.4], [1.85, 0], [2, 0]], k); r.brasZ = 1; r.lean = 13 * v; r.av = .07 * v; r.sq = v < 0 ? .09 * -v : -.03 * v; r.dy = k > 1.05 && k < 1.6 ? -10 : 0; r.expr = k < 1.8 ? 'fache' : 'rire'; const p1 = k > .3 && k < .6, p2 = k >= .6 && k < .9; r.mains = [p2 ? [132, 34, 40] : [56, 52, 40], p1 ? [132, 30, 40] : [62, 46, 40]]; r.pied = k > 1.08 && k < 1.75 ? suite([[1.08, 0], [1.2, 1], [1.58, 1], [1.75, 0]], k) : 0; const C = [[.36, [132, -96]], [.66, [132, -94]], [1.2, [138, -88]]].filter(c => k >= c[0]).pop(); if (C) { r.coup = k - C[0]; r.cible = C[1]; } r.mouth = r.coup < .28 ? .9 : 0; r.vm = 'A'; r.profil = 1; }
  if (act === 'relever') { r.expr = p < .5 ? 'triste' : 'content'; r.sq = Math.sin(p * Math.PI) * .06; } return r;
}
/* gestes des mains : [écart, hauteur sous l'épaule, vers l'avant, exact, forme] pour la main arrière puis avant */
const GESTES = [[[84, 128], [112, 66, 20, 0, 'ouv']], [[108, 74, 10, 0, 'ouv'], [116, 60, 20, 0, 'ouv']], [[84, 126], [96, 6, 30, 0, 'doigt']], [[70, 104], [124, 34, 10, 0, 'ouv']], [[112, 40, 0, 0, 'ouv'], [84, 116]]];
const POSES = { colere: [[[62, 98], [62, 98]], [[118, 60], [110, 10, 30, 0, 'doigt']]], surprise: [[[112, -18, 0, 0, 'ouv'], [112, -26, 0, 0, 'ouv']], [[104, 30, 0, 0, 'ouv'], [108, 18, 0, 0, 'ouv']]], cri: [[[86, -34, 20, 0, 'ouv'], [86, -40, 20, 0, 'ouv']], [[124, 20, 0, 0, 'ouv'], [124, 4, 0, 0, 'ouv']]], chuchote: [[[84, 128], [40, -6, 60, 0, 'ouv']]], peur: [[[34, 42], [34, 46]], [[42, 20], [42, 28]]], triste: [[[74, 134], [74, 134]], [[36, 60], [74, 134]]], joie: [[[120, -30, 0, 0, 'ouv'], [120, -44, 0, 0, 'ouv']], [[108, 60, 0, 0, 'ouv'], [116, 6, 0, 0, 'ouv']]] };
const melange = (a, b, k) => a.map((v, i) => [lerp(v[0], b[i][0], k), lerp(v[1], b[i][1], k), lerp(v[2] || 0, b[i][2] || 0, k), 0, (k > .5 ? b : a)[i][4] || '']);
const REPOS_MAINS = [[86, 128], [86, 128]];
function gestes(k, emo, n) { // enchaîne des gestes pendant que le personnage parle
  const L = POSES[emo] || GESTES, pas = POSES[emo] ? 1.3 : 1.05, i = Math.floor(k / pas), q = clamp((k - i * pas) / .3, 0, 1), e = 1 + 1.9 * (q - 1) ** 3 + .9 * (q - 1) ** 2, g = j => j < 0 ? REPOS_MAINS : L[(j * (POSES[emo] ? 1 : 2) + n) % L.length]; return melange(g(i - 1), g(i), e);
}
/* forme de la bouche d'après les lettres qui sont en train d'être dites */
function levres(txt, k, duree) { const T = String(txt || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), n = T.length; if (!n) return null; const i = Math.floor(clamp(k / duree, 0, .999) * n); if (/[.,!?;:]/.test(T[i]) || 'mbp'.includes(T[i])) return [.1, 'M']; for (let j = 0; j < 3; j++) { const l = T[(i + j) % n]; if (l === 'a') return [.95, 'A']; if ('ouw'.includes(l)) return [.7, 'O']; if ('eiy'.includes(l)) return [.6, 'E']; } return [.25, 'M']; }
const CHOCS = ['surpris', 'machoire', 'explose', 'peur', 'rage'];
const EMO_EXPR = { colere: 'fache', surprise: 'surpris', peur: 'peur', triste: 'triste', joie: 'rire', rigole: 'rire', tendre: 'amoureux', moqueur: 'malin', degoute: 'degoute', pleure: 'pleure', timide: 'timide', fatigue: 'fatigue', rage: 'rage', kawaii: 'kawaii', blase: 'blase', hypno: 'hypno', gene: 'gene' };
Object.assign(POSES, { kawaii: [[[34, 34], [34, 34]], [[40, 18], [40, 18]]], blase: [[[84, 130], [84, 130]], [[84, 130], [104, 70, 0, 0, 'ouv']]], hypno: [[[34, 26, 78, 0, 'ouv'], [34, 26, 78, 0, 'ouv']]], gene: [[[84, 128], [44, -40]], [[84, 128], [50, -44]]], rage: [[[96, -20, 20, 0, 'ouv'], [96, -28, 20, 0, 'ouv']], [[70, 60, 40, 0, 'ouv'], [70, 50, 50, 0, 'ouv']]], rigole: [[[58, 74], [58, 74]], [[112, 40, 0, 0, 'ouv'], [58, 70]]], tendre: [[[30, 62], [34, 58]], [[84, 128], [104, 50, 20, 0, 'ouv']]], moqueur: [[[66, 100], [100, 8, 30, 0, 'doigt']], [[66, 100], [66, 100]]], degoute: [[[104, 50, 0, 0, 'ouv'], [96, 34, 30, 0, 'ouv']]], pleure: [[[46, -8], [46, -8]], [[52, 6], [52, 6]]], timide: [[[24, 104], [28, 100]], [[24, 110], [28, 106]]], fatigue: [[[72, 136], [72, 136]], [[72, 136], [44, 8]]] });
const taille = f => f ? mesures(f).tete * 1.35 * (f.size || 1) : 215;
/* transformation complète d'un élément à l'écran */
function pose(st, f) { const ap = actPose(st.act, st.actT, ACTS[st.act]?.[1] || 1), rot = (st.rot || 0) + ap.rot, dir = st.flip ? -1 : 1; return { ap, rot, dir, x: st.x + (ap.dx + (ap.av || 0) * taille(f) * dir) * st.s, y: st.y + ap.dy * st.s - Math.abs(Math.sin(rot)) * 30 * st.s, sc: st.s * (st.pop ?? 1) }; }
function tete(it, S) { // centre du visage dans le décor, sommet du crâne et taille
  let st = S.m.get(it.uid), f = cfgOf(it.ref), place = 0; const d = chauffeur(S, st); if (d) { st = d; place = 1; } const P = pose(st, f); let ox = 0, oy = 0, k = 1;
  if (f && VEHIC[st.ride]) { const v = VEHIC[st.ride], q = siege(st.ride, f, place); ox = q.x; oy = q.y - (v.vol || 0); k = q.k; }
  const sz = f ? (f.size || 1) * k : 1, b = boxOf(it), pt = h => { const a = P.rot * P.dir, x = ox * P.dir * P.sc, y = (oy - h) * P.sc; return { x: P.x + x * Math.cos(a) - y * Math.sin(a), y: P.y + x * Math.sin(a) + y * Math.cos(a) }; };
  const M = f && mesures(f, !!VEHIC[st.ride] && (!VEHIC[st.ride].garde || f.move !== 'fauteuil')); return f ? { ...pt(M.tete * sz), haut: pt(M.haut * sz), r: M.r * sz * P.sc, st } : { ...pt(b.h * .5), haut: pt(b.h), r: b.h * .36 * P.sc, st };
}
/* le plus proche de quelqu'un : celui dont on voit l'épaule */
const compagnon = (sc, S, it) => sc.items.filter(i => i !== it && cfgOf(i.ref) && S.m.get(i.uid)?.vis).sort((a, b) => Math.abs(S.m.get(a.uid).x - S.m.get(it.uid).x) - Math.abs(S.m.get(b.uid).x - S.m.get(it.uid).x))[0];
function camCible(sc, S, cam) {
  const plein = { x: W / 2, y: H / 2, z: 1 }; if (!cam || !cam.plan || cam.plan === 'large') return plein; let x0, y0, x1, y1;
  const cadre = (it, visage) => { const t = tete(it, S), st = t.st, h = visage ? t.r * 3 : boxOf(it, st).h * st.s, w = visage ? t.r * 3 : boxOf(it, st).w * st.s; if (visage) return [t.x - w / 2, t.y - h / 2, t.x + w / 2, t.y + h / 2]; const f = Math.abs(st.rot) > .7, a = Math.abs(actPose(st.act, st.actT, ACTS[st.act]?.[1] || 1).rot) > .7; return a ? [st.x - 200 * st.s, st.y - 210 * st.s, st.x + 200 * st.s, st.y + 16] : f ? [Math.min(t.x, st.x) - 80 * st.s, st.y - 170 * st.s, Math.max(t.x, st.x) + 80 * st.s, st.y + 20] : [st.x - w / 2, st.y - h, st.x + w / 2, st.y + 12]; };
  const gens = sc.items.filter(i => cfgOf(i.ref) && S.m.get(i.uid)?.vis);
  if (cam.plan === 'dos') { if (!gens.length) return plein; const X = gens.map(i => S.m.get(i.uid).x), z = clamp(W * .8 / (Math.max(...X) - Math.min(...X) + 260), 1.15, 1.6), y = Math.min(...gens.map(i => S.m.get(i.uid).y)) - 66 - H / 2 / z; return { x: clamp((Math.max(...X) + Math.min(...X)) / 2, W / 2 / z, W - W / 2 / z), y: clamp(y, H / 2 / z, H - H / 2 / z), z }; }
  if (cam.plan === 'epaule') { const it = itemIn(sc, cam.uid), o = it && S.m.get(it.uid) && compagnon(sc, S, it); if (o) { const t = tete(it, S), c = Math.sign(S.m.get(o.uid).x - S.m.get(it.uid).x) || 1, z = clamp(H * .84 / (t.r * 5.4), 1.2, 4.5); return { x: clamp(t.x + c * W * .13 / z, W / 2 / z, W - W / 2 / z), y: clamp(t.y + t.r * .9, H / 2 / z, H - H / 2 / z), z, penche: c * .028, devant: o, cote: c }; } cam = { plan: cfgOf(it?.ref || {}) ? 'gros' : 'moyen', uid: cam.uid }; }
  const l = cam.plan === 'groupe' ? sc.items.filter(i => cfgOf(i.ref) && S.m.get(i.uid)?.vis) : [itemIn(sc, cam.uid)].filter(i => i && S.m.get(i.uid)); if (!l.length) return plein;
  l.forEach(i => { const b = cadre(i, cam.plan === 'gros'); if (x0 == null) [x0, y0, x1, y1] = b; else { x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); } });
  const z = clamp(Math.min(W * .86 / (x1 - x0), H * (cam.plan === 'gros' ? .92 : .84) / (y1 - y0)), 1, 7); return { x: clamp((x0 + x1) / 2, W / 2 / z, W - W / 2 / z), y: clamp((y0 + y1) / 2, H / 2 / z, H - H / 2 / z), z };
}
/* tout ce que le personnage exprime à cet instant : angles du corps et de la tête, regard, mains, visage */
function jeu(it, st, o) { // o : { t, mouth, dit: { k, emo, vm }, vers: { x, y } endroit regardé, vues }
  const f = cfgOf(it.ref), h = parseInt(it.uid.slice(-3), 36) % 100 / 10, ap = actPose(st.act, st.actT, ACTS[st.act]?.[1] || 1), t = o.t + h, H = st.flip ? -1 : 1, d = o.dit, emo = d?.emo, w = st.walk || 0, couche = Math.abs(st.rot) > .5, roule = !!st.ride, libre = !ap.arms && !ap.mains && !st.hold && !w && !couche && !roule;
  const p = { t, walk: w, wp: st.wp, run: st.run, expr: ap.expr && !d ? ap.expr : EMO_EXPR[emo] || st.expr, mouth: o.mouth || (d ? 0 : ap.mouth || 0), vm: d?.vm || ap.vm, emo, sansZ: ap.sansZ, mange: ap.mange, blink: t % 3.7 < .13 || t % 9.1 < .1, arms: ap.arms || (couche ? [1.6, 1.6] : null), hold: st.hold, H: roule ? 1 : H, noShadow: ap.dy < -40 || Math.abs(st.rot + ap.rot) > .5, sq: ap.sq + (st.sq || 0), tilt: ap.tilt, lean: ap.lean + (st.lean || 0), flot: ap.flot || 0 };
  let yaw = roule ? 48 : lerp(30, st.run ? 74 : 62, w), th = roule ? 40 : lerp(26, st.run ? 66 : 54, w), gx = 0, gy = 0; const e = p.expr; // angles vers l'avant du personnage
  if (o.vers && !couche && !ap.tour) { const dx = (o.vers.x - st.x) * H, dy = o.vers.y - st.y, av = Math.sign(dx) || 1; th = av * (Math.abs(dx) < 60 ? 14 : 50); if (!roule && !w) yaw = av < 0 ? -6 : 40; gx = av * .55; gy = clamp(dy / 260, -.5, .5); if (d && t % 4.2 > 3.4) { th *= .35; gx = 0; } } else if (!w && t % 7 > 5.6) gx = Math.sin(t) > 0 ? .7 : -.7; // petit regard ailleurs
  if (['triste', 'pleure', 'fatigue', 'timide'].includes(e)) { gy = .6; p.tilt += e === 'timide' ? 8 : 5; p.sq += .02; } if (e === 'pleure') { p.sq += Math.sin(t * 9) * .012; p.lean += 6; } if (e === 'degoute') p.lean -= 8; if (e === 'timide' || e === 'gene') gx = -.6; if (e === 'blase') { gx = .7; gy = -.1; p.tilt -= 3; } if (e === 'pierre') { gx = 0; p.blink = false; } if (e === 'fatigue') p.sq += .025; if (e === 'fache') p.lean += 6; if (e === 'peur' && !st.act) p.lean -= 6; if (e === 'surpris') p.sq -= .03;
  if (d) {
    const s = Math.sin(d.k * 5.3 + h) + Math.sin(d.k * 3.1); p.tilt += s * (emo === 'triste' || emo === 'chuchote' ? 1.5 : 4); p.sq -= .02 * (o.mouth || 0) * (emo === 'cri' || emo === 'colere' ? 2.4 : 1); p.brow = Math.max(0, s * .5);
    if (emo === 'cri') p.lean += 12; if (emo === 'chuchote') { p.lean += 16; p.sq += .05; p.malin = true; } if (emo === 'peur') p.lean -= 10; if (emo === 'surprise' && d.k < .5) p.sq -= .1 * Math.sin(d.k / .5 * Math.PI); if (libre) p.mains = gestes(d.k, emo, Math.floor(h));
  } else if (libre && f.move !== 'fauteuil') { const P = { fache: 'colere', peur: 'peur', pleure: 'pleure', timide: 'timide', triste: 'triste', rage: 'rage', explose: 'colere', gele: 'peur', malade: 'timide', bave: 'tendre', kawaii: 'kawaii', hypno: 'hypno', gene: 'gene', fontaine: 'triste' }[e]; if (P) p.mains = POSES[P][0]; else if (e === 'rire') { const v = 100 + Math.sin(t * 9) * 5; p.mains = [[86, v, 0, 0, 'ouv'], [86, v, 0, 0, 'ouv']]; } }
  if (ap.mains) p.mains = ap.mains; if (ap.brasZ) p.brasZ = ap.brasZ; if (e === 'rire' && !w && !st.act) p.sq += Math.sin(t * 13) * .014;
  if (ap.profil) { yaw = 60; th = 46; gx = .4; gy = 0; } if (ap.marche && !f.dessin) { p.walk = ap.marche; p.wp = ap.wp; }
  if (ap.mange) p.hold = REPAS.includes(st.hold) ? st.hold : REPAS[Math.floor(h * 10) % REPAS.length];
  if (ap.pied && !roule && f.move !== 'fauteuil') { const G = gabarit(f), a = ap.pied, L = (G.j + 58) * .56, haut = (G.j * .9 + 30) * .56; p.ped = q => q === H ? [H * lerp(12, L, a), lerp(-4, -haut, a)] : [-H * 10, -4]; p.pedK = .15 * H; p.mains = [[70, 60, 40], [80, 40, -20]]; } else if (ap.pied > .3) p.mains = [[56, 52, 40], [170, 34, 60]];
  let y = yaw, z = th, m = p.mains;
  if (!roule) { y *= H; z *= H; p.lean *= H; p.tilt *= H; gx *= H; }
  if (!roule && o.vues) { // on ne saute jamais d'une pose à l'autre
    const V = o.vues.get(it.uid), dt = V ? o.t - V.t : 1; if (V && dt >= 0 && dt < .2) { const a = 1 - Math.exp(-dt * 13); y = lerp(V.y, y, a); z = lerp(V.z, z, 1 - Math.exp(-dt * 17)); gx = lerp(V.gx, gx, a); p.te = V.e === e ? V.te + dt : 0; if (dt > 0) { let u = V.el || 0, v = (V.ev || 0) - (w * H - (V.w || 0)) * 5.5; for (let i = 0; i < 4; i++) { v += (-95 * u - 7 * v) * dt / 4; u += v * dt / 4; } p.elan = clamp(u, -.8, .8); p.ev = v; } else { p.elan = V.el; p.ev = V.ev; } if (CHOCS.includes(e) && p.te < .6) p.sq -= Math.exp(-p.te * 7) * Math.cos(p.te * 22) * .13; if (m || V.m) { m = melange(V.m || REPOS_MAINS, m || REPOS_MAINS, a); if (!p.mains && (!libre || Math.abs(m[0][1] - 128) + Math.abs(m[1][1] - 128) + Math.abs(m[1][0] - 86) < 6)) m = null; } } o.vues.set(it.uid, { t: o.t, y, z, gx, m, e, te: p.te ?? 9, w: w * H, el: p.elan || 0, ev: p.ev || 0 });
  }
  if (o.tourne != null && !roule) { y = z = o.tourne; gx = 0; p.mains = m = null; }
  return Object.assign(p, { yaw: y + ap.tour * H, th: z + ap.tour * H * (st.act === 'tourner' ? 1 : .4), gx, gy, mains: m });
}
function drawItem(c, it, st, o) { // o : {t, mouth, dit, vers, vues, alpha, amis}
  const f = cfgOf(it.ref), h = parseInt(it.uid.slice(-3), 36) % 100 / 10, P = pose(st, f), ap = P.ap, t = o.t, volume = f && !f.dessin, V = f && VEHIC[st.ride], dir = it.ref.k === 't' || volume && !V ? 1 : P.dir; c.save(); c.globalAlpha *= (o.alpha ?? 1);
  const outil = d => { if (!f || V || !st.act || ap.e == null && ap.coup == null && !ap.miettes) return; c.save(); c.translate(st.x, st.y); c.scale(st.s * P.dir, st.s); accessoire(c, st.act, ap, st.actT, taille(f), d, P.dir); c.restore(); }; outil(false); c.save();
  c.translate(P.x, P.y); c.rotate(P.rot * P.dir); c.scale(P.sc * (volume ? 1 : ap.sx) * dir, P.sc); if (!volume && ap.sq) c.scale(1 + ap.sq * .7, 1 - ap.sq); c.lineJoin = 'round';
  if (f) { const p = jeu(it, st, o); if (V) drawVehicule(c, st.ride, [{ f, p }, ...(o.amis || []).map(a => ({ f: cfgOf(a.it.ref), p: jeu(a.it, { ...a.st, flip: st.flip, x: st.x - 60 * P.dir }, a.o) }))], t + h, st.wp); else drawPerso(c, allure(f, st.act && ap.e > .5 ? st.act : st.act === 'musique' ? 'musique' : ''), p); }
  else if (it.ref.k === 'o') { const ob = OBJETS[it.ref.id]; if (o.mouth) c.scale(1 + o.mouth * .04, 1 - o.mouth * .05); ob && ob.d(c, { nuit: o.nuit, t: t + h, walk: st.walk, wp: st.wp }); }
  else if (it.ref.k === 't') { c.font = TFONT; c.textAlign = 'center'; c.lineWidth = 16; c.strokeStyle = '#17324d'; c.strokeText(it.ref.text, 0, -28); c.fillStyle = it.ref.color || '#ffc93c'; c.fillText(it.ref.text, 0, -28); }
  else { const im = imgOf(it.ref.a); if (st.walk) c.rotate(Math.sin(st.wp) * .05 * st.walk); if (o.mouth) c.scale(1 + o.mouth * .04, 1 - o.mouth * .06); if (im) c.drawImage(im, -120 * im.width / im.height, -240, 240 * im.width / im.height, 240); }
  if (st.etinc > 0 && st.etinc < 1) { const b = boxOf(it, st); for (let i = 0; i < 9; i++) star(c, Math.cos(i * .7) * b.w * (.3 + st.etinc * .5), -b.h / 2 + Math.sin(i * .7) * b.h * (.25 + st.etinc * .4), 15 * (1 - st.etinc) + 3, '#ffe27a', 0, i); }
  c.restore(); outil(true); c.restore();
}
/* o : {t, mouths, cam, bulle, over, editeur, tenus (poses gardées), bandes} */
function rendre(c, sc, S, o) {
  let cam = { x: W / 2, y: H / 2, z: 1 }; if (o.cam) { cam = camCible(sc, S, S.cam); if (S.cam2) { const b = camCible(sc, S, S.cam2), k = S.camK; cam = { x: lerp(cam.x, b.x, k), y: lerp(cam.y, b.y, k), z: Math.exp(lerp(Math.log(cam.z), Math.log(b.z), k)), penche: lerp(cam.penche || 0, b.penche || 0, k), devant: k > .5 ? b.devant : cam.devant, cote: k > .5 ? b.cote : cam.cote, kd: b.devant && cam.devant ? 1 : b.devant ? k : 1 - k }; } }
  const plan = o.cam ? (S.cam2 && S.camK > .5 ? S.cam2 : S.cam).plan : 'large', dos = plan === 'dos', grand = c.canvas.width >= 600, beau = grand && !souffleEcran.leger, dev = o.cam && cam.devant && itemIn(sc, cam.devant.uid) ? cam.devant : null;
  /* un choc secoue l'image : grosse surprise ou coup de karaté */
  let choc = 9; if (o.vues && o.cam) for (const it of sc.items) { const V = o.vues.get(it.uid), st = S.m.get(it.uid); if (!st?.vis || !cfgOf(it.ref)) continue; if (V && CHOCS.includes(V.e) && V.te < choc && V.te < 1 && o.t - V.t < .3) choc = V.te; if (st.act === 'karate') { const a = actPose('karate', st.actT, ACTS.karate[1]); if (a.coup < .4) choc = Math.min(choc, a.coup + .06); } } if (choc < 1) cam = { ...cam, z: cam.z * (1 + .05 * Math.exp(-choc * 7) * Math.cos(choc * 24)) + .012, x: cam.x + Math.sin(choc * 70) * 7 * Math.exp(-choc * 9) / cam.z };
  c.save(); c.translate(W / 2, H / 2); c.scale(cam.z, cam.z); if (cam.penche) { c.rotate(cam.penche); c.scale(1.05, 1.05); } c.translate(-cam.x, -cam.y); const nuit = S.meteo2 ? lerp(+nuitEn(S), S.nuit2, S.meteoK) : +nuitEn(S); VENT = ventDe(sc.bg, S.meteo2 || S.meteo, o.t); const fond = x => drawDecor(x, sc.bg, o.t, imgOf, defilable(sc.bg) ? S.off : 0, nuit), flou = beau && o.cam && !dos ? clamp((cam.z - 1.25) / .8, 0, 1) : 0; if (flou < 1) fond(c); if (flou > 0) flouter(c, 'fond', flou, fond);
  const lums = S.lum2 && S.lum2 !== S.lum ? [[S.lum, 1 - S.lumK], [S.lum2, S.lumK]] : [[S.lum || 'normal', 1]], lm = lums[lums.length - 1][1] > .5 ? lums[lums.length - 1][0] : lums[0][0]; for (const [l, k] of lums) eclairerFond(c, l, k, sc.bg, nuit, o.t);
  const met = a => { const k = S.meteo2 ? S.meteoK : 0; if (S.meteo2 !== S.meteo) drawMeteo(c, S.meteo, o.t, 1 - k, a, sc.bg); if (S.meteo2) drawMeteo(c, S.meteo2, o.t, S.meteo2 === S.meteo ? 1 : k, a, sc.bg); }; met(true);
  /* qui regarde qui : on se tourne vers celui qui parle, et celui qui parle vers le plus proche */
  const la = sc.items.filter(i => cfgOf(i.ref) && S.m.get(i.uid)?.vis), parleurs = la.filter(i => o.dits?.[i.uid]), actif = la.find(i => S.m.get(i.uid).act), ou = u => { const s = S.m.get(u), v = chauffeur(S, s); return v ? { x: v.x - 60 * (v.flip ? -1 : 1), y: v.y } : s; };
  const vers = it => { const P0 = ou(it.uid), autres = l => l.filter(i => i !== it).sort((a, b) => Math.abs(ou(a.uid).x - P0.x) - Math.abs(ou(b.uid).x - P0.x))[0], q = o.dits?.[it.uid] ? autres(parleurs) || autres(la) : autres(parleurs) || (actif && actif !== it ? actif : null); return q ? ou(q.uid) : null; };
  const pour = it => { const h = o.tenus?.get(it.uid); return { t: h ? h.t : o.t, mouth: h ? h.mouth : o.mouths?.[it.uid], dit: h ? h.dit : o.dits?.[it.uid], vers: vers(it), vues: o.vues, tourne: dos && !it.ref.a ? 180 + (parseInt(it.uid.slice(-2), 36) % 5 - 2) * 5 : null }; };
  /* comme dans un vrai dessin animé, on garde chaque pose 1/12 de seconde (1/24 quand ça va vite) ; le trajet, lui, reste fluide */
  const tenir = (it, st) => { if (!o.tenus || !cfgOf(it.ref)) return st; const n = st.run || st.ride || st.act === 'karate' ? 24 : 12, i = Math.floor(o.t * n + .001), h = o.tenus.get(it.uid); if (!h || h.i !== i || h.n !== n || h.st.act !== st.act) { o.tenus.set(it.uid, { i, n, t: i / n, st: { ...st }, mouth: o.mouths?.[it.uid], dit: o.dits?.[it.uid] }); return st; } return { ...h.st, x: st.x, y: st.y, s: st.s, pop: st.pop, etinc: st.etinc, rot: st.rot, vis: st.vis, ride: st.ride, flip: st.flip }; };
  const dehors = c, groupe = beau ? toileFx('groupe', c.canvas.width, c.canvas.height) : null; if (groupe) { groupe.setTransform(c.getTransform()); groupe.lineJoin = 'round'; c = groupe; }
  for (const it of sc.items) {
    let st = S.m.get(it.uid); if (!st) continue; if (!st.vis) { if (o.editeur) drawItem(c, it, st, { t: 0, alpha: .28 }); continue; } if (cfgOf(it.ref) && chauffeur(S, st)) continue; if (dev === it && (cam.kd ?? 1) > .5) continue; st = tenir(it, st);
    if (S.off && it.ref.k === 'o' && !CIEL.includes(it.ref.id) && !st.walk) { const P = W + 520; st = { ...st, x: (((st.x - S.off + 260) % P) + P) % P - 260 }; }
    const amis = VEHIC[st.ride] ? sc.items.filter(a => { const s = S.m.get(a.uid); return s && s.vis && s.ride === 'avec:' + it.uid && cfgOf(a.ref); }).slice(0, 1).map(a => ({ it: a, st: S.m.get(a.uid), o: pour(a) })) : null;
    drawItem(c, it, st, { ...pour(it), amis, nuit: nuit > .5 || sc.bg.k === 'nuit' });
  }
  if (groupe) { c = dehors; poserGroupe(c, groupe, lm, lums.find(l => l[0] === lm)[1], sc.bg, nuit, cam.z); }
  for (const it of sc.items) { const st = S.m.get(it.uid); if (!st?.vis || !st.fx || !cfgOf(it.ref) && it.ref.k !== 'i') continue; const q = tete(it, S); c.save(); c.translate(q.haut.x, Math.min(q.haut.y, q.y - q.r * .8)); const k = q.r / 62; c.scale(k, k); drawEffet(c, st.fx, o.t, st.rot > .5 ? 60 : 190); c.restore(); }
  if (sc.bg.k !== 'img') DECORS.vent(c, sc.bg.k, o.t, ['pluie', 'neige', 'orage'].includes(S.meteo) ? 0 : 1, nuit); voileNuit(c, sc.bg, nuit); met(false);
  if (o.cam) { /* tout ce qui est plus près de la caméra que la scène */
    c.save(); const M = c.getTransform(), k = c.canvas.width / W; c.setTransform(k, 0, 0, k, 0, 0);
    if (dev && grand) { const st = S.m.get(dev.uid), f = cfgOf(dev.ref), m = mesures(f), z = f.size || 1, s = 205 / (m.r * z), g = cam.cote > 0 ? 1 : -1; flouter(c, 'epaule', cam.kd ?? 1, x => { drawItem(x, dev, { ...st, ride: null, act: null, rot: 0, walk: 0, fx: null, hold: null, s, x: W / 2 + g * 440, y: 372 + m.tete * z * s, flip: g > 0 }, { ...pour(dev), vues: null, vers: null, tourne: g * -142 }); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(26,16,58,.34)'; x.fillRect(0, 0, 9999, 9999); }, 320); }
    if (beau && !o.editeur) premierPlan(c, sc.bg, o.t, cam, nuit); for (const [l, a] of lums) airDuPlan(c, l, a, o.t); if (choc < .5 && ['gros', 'epaule', 'moyen'].includes(plan)) traitsDeChoc(c, choc); if (o.bandes) bandesCine(c); c.setTransform(M); c.restore();
  } else for (const [l, a] of lums) if (LUMS[l].coins && !o.editeur) airDuPlan(c, l, a, o.t); if (!o.over) { c.restore(); papier(c); } else { papier(c); o.over(c); c.restore(); } if (o.bulle) drawBulle(c, sc, o.bulle, S, cam);
}
function wrap(c, text, max) { const out = []; for (const para of String(text).replace(/ ([?!:;»])/g, '\u00a0$1').split('\n')) { let l = ''; for (let w of para.split(/[ \t]+/)) { while (c.measureText(w).width > max && w.length > 1) { let n = w.length; while (n > 1 && c.measureText(w.slice(0, n)).width > max) n--; if (l) { out.push(l); l = ''; } out.push(w.slice(0, n)); w = w.slice(n); } const q = l ? l + ' ' + w : w; if (c.measureText(q).width > max && l) { out.push(l); l = w; } else l = q; } out.push(l); } return out; }
function drawBulle(c, sc, b, S, cam) {
  const it = b.uid && itemIn(sc, b.uid); c.save(); let fs = 34, L; const max = it ? 430 : 980;
  do { c.font = `700 ${fs}px ui-rounded,"Trebuchet MS",sans-serif`; L = wrap(c, b.text, max); fs -= 3; } while (L.length > 5 && fs > 17); fs += 3;
  const lh = fs * 1.22, w = Math.max(60, ...L.map(l => c.measureText(l).width)) + 48, h = L.length * lh + 30; c.textBaseline = 'middle';
  if (!it) { rrPath(c, (W - w) / 2, H - h - 24, w, h, 18); c.fillStyle = 'rgba(16,28,48,.84)'; c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; L.forEach((l, i) => c.fillText(l, W / 2, H - h - 24 + 15 + lh * (i + .5))); c.restore(); return; }
  const q = tete(it, S), ec = p => [W / 2 + (p.x - cam.x) * cam.z, H / 2 + (p.y - cam.y) * cam.z], [fx, fy] = ec(q), R = q.r * cam.z, side = fx < W / 2 ? 1 : -1; let x, y, tip;
  if (fy - R - h - 40 > 10) { y = fy - R - h - 34; x = clamp(fx - w / 2 + side * 60, 14, W - w - 14); tip = [clamp(fx, x + 40, x + w - 40), fy - R - 6]; }
  else if (R < 230) { x = clamp(side > 0 ? fx + R + 44 : fx - R - 44 - w, 14, W - w - 14); y = clamp(fy - h / 2, 14, H - h - 14); tip = [side > 0 ? fx + R + 8 : fx - R - 8, clamp(fy, y + 24, y + h - 24)]; }
  else { x = (W - w) / 2; y = H - h - 24; tip = [clamp(fx, x + 50, x + w - 50), y - 34]; }
  const trace = () => { c.beginPath(); if (tip[1] > y + h) { c.moveTo(tip[0] - 20, y + h - 3); c.lineTo(tip[0], tip[1]); c.lineTo(tip[0] + 20, y + h - 3); } else if (tip[1] < y) { c.moveTo(tip[0] - 20, y + 3); c.lineTo(tip[0], tip[1]); c.lineTo(tip[0] + 20, y + 3); } else { const e = side > 0 ? x + 3 : x + w - 3; c.moveTo(e, tip[1] - 15); c.lineTo(tip[0], tip[1]); c.lineTo(e, tip[1] + 15); } };
  c.fillStyle = '#fff'; c.strokeStyle = '#17324d'; c.lineWidth = 10; c.lineJoin = 'round'; trace(); c.closePath(); c.stroke(); rrPath(c, x, y, w, h, 26); c.stroke(); c.fill(); trace(); c.fill(); c.fillStyle = '#17324d'; c.textAlign = 'center'; L.forEach((l, i) => c.fillText(l, x + w / 2, y + 15 + lh * (i + .5))); c.restore();
}

/* ---------- Lecture ---------- */
/* la ligne de son : chaque son est accroché à une brique (at), ou au début de la scène (at vide) */
const sonsEn = (sc, ids) => (sc.sons || []).filter(s => ids ? ids.includes(s.at) : !s.at || !sc.bricks.some(b => b.id === s.at));
const leadB = s => s.bricks.length ? .5 : 2.4;
function dureeDire(b, auto) { if (b.kind === 'rec') return (sons.get(b.a)?.buf.duration || b.dur || 1) / (V_RATE[b.emo] || 1) + .15; if (b.kind === 'synth') return dureeDite(b.text, b.v, b.emo) + (auto && b.uid && EMO[b.emo]?.avant ? EMO[b.emo].dur : 0); return clamp((b.text || '').length / 13 + 1.2, 1.8, 12); }
/* le film découpé en moments, avec leur durée estimée : sert à la barre de progression */
function planDuFilm(film, de, a) {
  const auto = film.bruits !== false, l = []; let t = 0;
  for (let i = de; i <= a; i++) {
    const s = film.scenes[i], S = etat0(s), B = s.bricks; let n = 0, av = leadB(s) + (i > de && s.trans !== 'coupe' ? .8 : 0);
    do { let z = n, d = .08; if (B.length) { do z++; while (B[z]?.avec); const g = B.slice(n, z); d = Math.max(...g.map(b => b.k === 'say' ? dureeDire(b, auto) + .25 : dureeB(b, S) + .08)); g.forEach(b => appliquer(S, b)); } if (z >= B.length) d += .9; l.push({ i, n, t, d: av + d }); t += av + d; av = 0; n = z; } while (n < B.length);
  }
  l.total = t; return l;
}
class Lecteur { // o : {from, only, debut, fin, dest, muet, onEnd}
  constructor(film, canvas, o = {}) { Object.assign(this, { film, cv: canvas, c: canvas.getContext('2d'), o, i: o.from || 0, last: o.only ? o.from : film.scenes.length - 1, dead: false }); }
  async prepare() { for (const s of this.film.scenes) { for (const b of s.bricks) if (b.kind === 'rec') try { await loadSon(b.a); } catch (e) { } for (const x of [s.bg.a, ...s.items.map(i => i.ref.a)]) if (x) { imgOf(x); await imgs.get(x).p; } } }
  start() {
    this.dests = AC ? [AC.destination] : []; if (this.o.dest) this.dests.push(this.o.dest); this.mus = new Musique(this.film.music, this.dests); this.amb = new Ambiance(this.dests); this.auto = this.film.bruits !== false; this.br = new Bruiteur(this.dests); this.pas = new Map(); this.snap = document.createElement('canvas'); this.snap.width = this.cv.width; this.snap.height = this.cv.height;
    this.plan = planDuFilm(this.film, this.o.only ? this.i : 0, this.last); this.t0 = this.tp = performance.now(); this.enter(this.t0, this.o.debut || 0); this.moment(Math.max(0, this.plan.findIndex(m => m.i === this.i && m.n === (this.o.debut || 0)))); const f = n => { if (this.dead) return; try { if (!this.pause) this.frame(n); this.o.suivre?.(this); } catch (e) { console.error(e); return this.stop(); } this.raf = requestAnimationFrame(f); }; this.raf = requestAnimationFrame(f);
  }
  /* se déplacer dans le film */
  moment(k) { this.mo = k; this.tm = performance.now(); }
  get temps() { const m = this.plan[this.mo]; return m ? m.t + Math.min(m.d, this.pause ? 0 : (performance.now() - this.tm) / 1000) : 0; }
  aller(k) {
    k = clamp(k, 0, this.plan.length - 1); const m = this.plan[k]; for (const r of this.run) try { r.src?.stop(); } catch (e) { } this.run = []; taire(); this.br.fin(); this.br.fin(); this.i = m.i; this.enter(performance.now(), m.n); this.moment(k); if (this.pause) this.figer();
  }
  figer() { const c = this.c, k = this.cv.width / W; c.setTransform(k, 0, 0, k, 0, 0); c.globalAlpha = 1; rendre(c, this.sc, copie(this.S), { t: 0, mouths: {}, dits: {}, vues: new Map(), bandes: this.film.cine, cam: true, bulle: null }); }
  pauser(oui) { // la voix de l'iPad ne sait pas reprendre au milieu d'un mot : on reprend au début du moment
    if (this.dead || !!this.pause === oui) return; if (oui) { this.pause = true; for (const r of this.run) try { r.src?.stop(); } catch (e) { } this.run = []; taire(); AC?.suspend?.().catch?.(() => { }); } else { this.pause = false; AC?.resume?.().catch?.(() => { }); this.aller(this.mo); }
  }
  enter(now, de = null) {
    const s = this.sc = this.film.scenes[this.i], first = de != null, n = de || 0; this.s0 = now; this.S = etatApres(s, n); this.bi = n; this.run = []; this.vit = 0; this.vues = new Map(); this.tenus = new Map(); this.pas.clear(); const am = s.sons?.filter(x => x.k === 'amb') || []; let v = sonsEn(s).find(x => x.k === 'amb')?.v; for (let j = 0; j < n; j++) v = am.find(x => x.at === s.bricks[j].id)?.v || v; this.ambi = v || null; this.reglerAmb(); if (!n) this.effets(sonsEn(s));
    if (this.auto && !first && s.trans === 'volet') this.br.joue('fouet');
    this.trans = first ? 'coupe' : s.trans && s.trans !== 'auto' ? s.trans : 'fondu'; this.td = this.trans === 'coupe' ? 0 : .8; if (this.td) this.snap.getContext('2d').drawImage(this.cv, 0, 0); this.next = this.td + (n ? .1 : leadB(s)); this.finS = null; if (!first) this.moment(this.plan.findIndex(m => m.i === this.i));
  }
  reglerAmb() { this.amb.choisir(this.ambi || (this.auto && ambDuDecor(this.sc.bg, nuitEn(this.S))) || null, !this.ambi); }
  effets(l) { for (const s of l) if (s.k === 'sfx') this.br.joue(s.v); else { this.ambi = s.v; this.reglerAmb(); } }
  parole(r, b) { // l'iPad dit la phrase
    const lt2 = () => (performance.now() - this.s0) / 1000, muet = () => { r.muet = true; r.on = true; r.D = lt2() - r.t0 + r.est; }; r.muetFn = muet; r.t1 = lt2();
    parler(b.text, b.v, { start: () => r.on = true, morceau: (t, d) => { r.txt = t; r.te = d; r.dk = lt2() - r.t0; }, end: ok => { if (ok || r.on) r.done = true; else muet(); } }, b.emo);
  }
  lance(b, lt) {
    const r = { b, t0: lt, D: dureeB(b, this.S) }; if (this.auto) for (const x of bruitsBrique(b, itemIn(this.sc, b.uid))) this.br.joue(...x); if (b.k === 'say') { r.D = 2;
      const E = EMO[b.emo], av = this.auto && E?.avant && b.uid ? E.dur : 0; if (av) this.br.joue(E.avant, 0, .9, timbre(cfgOf(itemIn(this.sc, b.uid)?.ref || {}))); r.av = av;
      if (b.kind === 'rec') { const s = sons.get(b.a); if (!s) r.D = .1; else { r.src = direEnregistre(s, b.emo, this.dests); r.env = s.env; r.at = AC.currentTime; r.D = r.src.d + .15; r.av = 0; } }
      else if (b.kind === 'synth') { r.est = dureeDite(b.text, b.v, b.emo); if (this.o.muet || !synthe() || this.run.some(x => x.b.kind === 'synth' && !x.muet)) { r.muet = true; r.on = true; r.D = r.est; } else { r.D = r.est * 2.4 + 5 + av; if (av) r.attend = av; else this.parole(r, b); } }
      else r.D = clamp((b.text || '').length / 13 + 1.2, 1.8, 12); }
    this.run.push(r);
  }
  bouge(r, b, k, m, dits) { // la bouche suit le son enregistré, ou les lettres du texte
    if (r.on && r.dk == null) r.dk = k; let lv; if (r.env) { const v = r.env[Math.floor((AC.currentTime - r.at) * 30 * r.src.k)] || 0; lv = [v, v > .5 ? 'A' : ['E', 'O', 'E', 'A'][Math.floor(k * 7) % 4]]; } else if (b.kind === 'bulle') lv = k < r.D * .7 && levres(b.text, k, r.D * .7) || [0]; else lv = r.on && (r.txt ? k - r.dk < r.te && levres(r.txt, k - r.dk, r.te) : levres(b.text, (k - r.dk) % (r.est * 1.05), r.est)) || [0];
    m[b.uid] = lv[0]; dits[b.uid] = { k, emo: b.emo, vm: lv[1] };
  }
  frame(now) {
    souffleEcran.mesure(now); const lt = (now - this.s0) / 1000, t = (now - this.t0) / 1000, dt = Math.min(.1, (now - this.tp) / 1000), B = this.sc.bricks, S = this.S; this.tp = now;
    for (const r of [...this.run]) { if (r.attend && lt - r.t0 >= r.attend) { r.attend = 0; this.parole(r, r.b); } if (r.muetFn && !r.on && !r.muet && lt - r.t1 > 1.8) r.muetFn(); if (r.done || lt - r.t0 >= r.D) { if (r.b.kind === 'synth' && !r.done && !r.muet) taire(); appliquer(S, r.b); this.run.splice(this.run.indexOf(r), 1); if (!this.run.length) this.next = lt + (r.b.k === 'say' ? .25 : .08); } }
    if (!this.run.length && lt >= this.next) { if (this.bi < B.length && (this.o.fin == null || this.bi < this.o.fin)) { const ids = [], q = this.plan.findIndex(m => m.i === this.i && m.n === this.bi); if (q > this.mo) this.moment(q); do { ids.push(B[this.bi].id); this.lance(B[this.bi++], lt); } while (this.bi < B.length && B[this.bi].avec); this.effets(sonsEn(this.sc, ids)); } else this.finS ??= lt + .9; }
    const V = copie(S), m = {}, dits = {}; let bulle = null, parle = false;
    for (const r of this.run) { const b = r.b, k = lt - r.t0; if (b.k !== 'say') { animer(V, S, b, k, r.D); continue; } if (b.kind !== 'bulle') parle = true; if (b.uid) this.bouge(r, b, k, m, dits); if (b.text && (b.kind === 'bulle' || r.muet || this.film.subs)) bulle = b; }
    /* décor qui défile : tout le monde avance sur place */
    const d = S.def && defilable(this.sc.bg) ? S.def : null; this.vit += clamp((d ? DEFIL[d.v] * d.dir : 0) - this.vit, -900 * dt, 900 * dt); S.off += this.vit * dt; V.off = S.off;
    if (Math.abs(this.vit) > 8) for (const it of this.sc.items) { const st = S.m.get(it.uid), v = V.m.get(it.uid); if (!cfgOf(it.ref) && it.ref.k !== 'i' || v.walk) continue; if (st.rot) { v.x = st.x -= this.vit * dt; continue; } st.wp += Math.abs(this.vit) * dt / foulee(st, Math.abs(this.vit) > 420); v.wp = st.wp; if (!v.act) { v.walk = Math.min(1, Math.abs(this.vit) / 200); v.run = Math.abs(this.vit) > 420; } v.flip = st.flip = this.vit < 0; }
    if (this.auto) { bruitsPas(this.sc, V, this.br, this.pas, S.meteo); if (!this.ambi) this.reglerAmb(); } else this.br.fin();
    this.amb.tick(S.meteo, t, [...V.m.values()].some(x => x.vis && x.fx === 'nuage'), parle); this.mus.tick(parle, this.amb.couvre);
    const c = this.c, k = this.cv.width / W; c.setTransform(k, 0, 0, k, 0, 0); c.globalAlpha = 1; rendre(c, this.sc, V, { t, mouths: m, dits, vues: this.vues, tenus: this.tenus, bandes: this.film.cine, cam: true, bulle });
    if (lt < this.td) { const q = ease(lt / this.td); c.save(); if (this.trans === 'volet') { c.beginPath(); c.rect(W * q, 0, W, H); c.clip(); } else c.globalAlpha = 1 - q; c.drawImage(this.snap, 0, 0, W, H); if (this.trans === 'volet') box(c, W * q, 0, 8, H, '#fff'); c.restore(); }
    if (this.finS != null && lt >= this.finS) { if (this.i >= this.last) return this.stop(true); this.i++; this.enter(now); }
  }
  stop(fini) { if (this.dead) return; this.dead = true; cancelAnimationFrame(this.raf); if (this.pause) AC?.resume?.().catch?.(() => { }); for (const r of this.run) try { r.src?.stop(); } catch (e) { } taire(); this.mus?.stop(); this.amb?.stop(); this.br?.stop(); this.o.onEnd?.(!!fini); }
}
/* ---------- Films de la première version : les anciennes scènes d'un même décor deviennent des briques ---------- */
function moderniser(f) {
  if (f.v === 2) return f; const out = []; let S = null, sc = null, old = null;
  const nb = o => sc.bricks.push(Object.assign({ id: uid() }, o)), paroles = s => { for (const l of s.lines || []) nb({ k: 'say', uid: l.uid || null, kind: l.kind, text: l.text || '', v: l.v, a: l.a, dur: l.dur }); }, cam = c => ({ plan: c?.plan || 'large', uid: c?.uid });
  for (const s of f.scenes) {
    if (!old || bgKey(old) !== bgKey(s)) { sc = { id: s.id, bg: s.bg, meteo: 'beau', trans: s.trans || 'auto', items: s.items.map(i => ({ uid: i.uid, ref: i.ref, x: i.path ? i.path[0][0] : i.x, y: i.path ? i.path[0][1] : i.y, s: i.s, flip: !!i.flip, expr: i.expr || 'content', hold: i.hold || null, fx: null, ride: null })), bricks: [] }; out.push(sc); for (const i of s.items) if (i.path) nb({ k: 'aller', uid: i.uid, x: i.x, y: i.y, path: i.path, v: 'marche' }); if (s.cam?.plan && s.cam.plan !== 'large') nb({ k: 'cam', ...cam(s.cam) }); }
    else {
      let n = 0; const av = () => n++ > 0; for (const p of old.items) if (!itemIn(s, p.uid)) nb({ k: 'pop', uid: p.uid, v: 0 });
      for (const i of s.items) { const p = itemIn(old, i.uid); if (!p) { if (!itemIn(sc, i.uid)) sc.items.push({ uid: i.uid, ref: i.ref, x: i.x, y: i.y, s: i.s, flip: !!i.flip, expr: i.expr || 'content', hold: i.hold || null, fx: null, ride: null }); nb({ k: 'pop', uid: i.uid, v: 1 }); continue; } if (i.path || Math.hypot(p.x - i.x, p.y - i.y) > 6) nb({ k: 'aller', uid: i.uid, x: i.x, y: i.y, path: i.path || null, v: 'marche', avec: av() }); if ((p.expr || 'content') !== (i.expr || 'content')) nb({ k: 'expr', uid: i.uid, v: i.expr }); if ((p.hold || null) !== (i.hold || null)) nb({ k: 'hold', uid: i.uid, v: i.hold || null }); }
      if ((old.cam?.plan || 'large') !== (s.cam?.plan || 'large') || s.cam?.uid !== old.cam?.uid) nb({ k: 'cam', ...cam(s.cam) });
    }
    let a = 0; for (const i of s.items) if (i.act && ACTS[i.act]) nb({ k: 'act', uid: i.uid, act: i.act, avec: a++ > 0 }); paroles(s); old = s;
  }
  f.scenes = out; f.v = 2; return f;
}
