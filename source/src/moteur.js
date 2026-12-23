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
  if (f) { const s = f.size || 1, hat = (f.acc || []).includes('chapeau') || f.ears === 'lapin'; return { w: (f.move === 'fauteuil' ? 150 : 132) * s, h: (hat ? 285 : 240) * s }; }
  if (it.ref.k === 'o') return OBJETS[it.ref.id] || { w: 100, h: 100 };
  if (it.ref.k === 't') { measure.font = TFONT; return { w: measure.measureText(it.ref.text || ' ').width + 30, h: 110 }; }
  const im = imgOf(it.ref.a); return { w: im ? 240 * im.width / im.height : 200, h: 240 };
}
/* ---------- État de la scène ---------- */
const VIT = { marche: 330, court: 720 }, DEFIL = { marche: 250, court: 640 };
function etat0(sc) {
  const m = new Map(); for (const i of sc.items) { const b = sc.bricks.find(b => b.uid === i.uid && ['entre', 'pop'].includes(b.k)); m.set(i.uid, { uid: i.uid, x: i.x, y: i.y, s: i.s, flip: !!i.flip, expr: i.expr || 'content', hold: i.hold, fx: i.fx, ride: i.ride, vis: !(b && (b.k === 'entre' || b.v)), rot: 0, a: 1, walk: 0, wp: 0 }); }
  return { m, cam: { plan: 'large' }, meteo: sc.meteo || 'beau', def: null, off: 0 };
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
  return { expr: .45, hold: .4, fx: .9, ride: .7, pop: .6, size: .8, cam: b.net ? .08 : 1.1, meteo: 1, defile: 1 }[b.k] || .5;
}
/* applique le résultat d'une brique terminée */
function appliquer(S, b, off = false) {
  const st = b.uid && S.m.get(b.uid);
  if (b.k === 'cam') S.cam = { plan: b.plan, uid: b.uid }; if (b.k === 'meteo') S.meteo = b.v; if (b.k === 'defile') S.def = b.v === 'stop' ? null : { v: b.v, dir: b.dir || 1 };
  if (!st) return; const w = st.wp;
  if (b.k === 'aller') { const p = chemin(b, st), L = longueurs(p), dx = b.x - p[Math.max(0, p.length - 4)][0]; if (Math.abs(dx) > 12) st.flip = dx < 0; st.wp = w + L[L.length - 1] / (20 * st.s); st.x = b.x; st.y = b.y; st.rot = 0; descendre(S, st); }
  if (b.k === 'entre') { st.vis = true; st.flip = b.cote === 'd'; } if (b.k === 'sort') { st.vis = false; st.rot = 0; descendre(S, st); }
  if (b.k === 'pop') st.vis = !!b.v; if (b.k === 'expr') st.expr = b.v; if (b.k === 'hold') st.hold = b.v; if (b.k === 'fx') st.fx = b.v; if (b.k === 'size') st.s = clamp(st.s * b.v, .25, 4);
  if (b.k === 'act') { if (b.act === 'tomber') st.rot = 1.5; if (b.act === 'relever') st.rot = 0; }
  if (b.k === 'ride') { descendre(S, st); if (VEHIC[st.ride] && !b.v) for (const o of S.m.values()) if (o.ride === 'avec:' + st.uid) { o.x = st.x - 150 * st.s; o.y = st.y; o.ride = null; } st.ride = b.v || null; st.rot = 0; }
}
function descendre(S, st) { const d = chauffeur(S, st); if (d) { st.x = clamp(d.x - 170 * d.s, 60, W - 60); st.y = d.y; st.ride = null; } }
function etatApres(sc, n) { const S = etat0(sc); for (let i = 0; i < n && i < sc.bricks.length; i++) appliquer(S, sc.bricks[i]); return S; }
/* image intermédiaire d'une brique, à k secondes sur D */
function animer(V, S, b, k, D) {
  const st = b.uid && V.m.get(b.uid), q = clamp(k / D, 0, 1), e = ease(q);
  if (b.k === 'cam') { V.cam2 = { plan: b.plan, uid: b.uid }; V.camK = e; } if (b.k === 'meteo') { V.meteo2 = b.v; V.meteoK = q; }
  if (!st) return; let relev = 0;
  if (['aller', 'entre', 'sort'].includes(b.k)) {
    if (st.rot) { relev = .7; st.rot *= 1 - ease(clamp(k / .7, 0, 1)); if (k < .7) return; } const r = ease2(clamp((k - relev) / (D - relev), 0, 1)); let p; const drv = chauffeur(S, st); if (drv) { st.x = drv.x - 170 * drv.s; st.y = drv.y; st.ride = null; }
    if (b.k === 'aller') p = chemin(b, st); else if (b.k === 'entre') { st.vis = true; p = [[cote(b), st.y], [st.x, st.y]]; } else p = [[st.x, st.y], [cote(b), st.y]];
    const L = longueurs(p), T = L[L.length - 1], d = r * T; let i = 1; while (i < L.length - 1 && L[i] < d) i++; const z = clamp((d - L[i - 1]) / (L[i] - L[i - 1] || 1), 0, 1); st.x = lerp(p[i - 1][0], p[i][0], z); st.y = lerp(p[i - 1][1], p[i][1], z);
    const dx = p[Math.min(i + 2, p.length - 1)][0] - p[Math.max(0, i - 3)][0]; if (Math.abs(dx) > 12) st.flip = dx < 0; st.walk = T > 4 ? Math.min(1, 8 * r + .1, 8 * (1 - r)) : 0; st.wp += d / (20 * st.s); st.run = b.v === 'court';
  }
  if (b.k === 'act') { st.act = b.act; st.actT = k; if (b.act === 'tomber') st.rot = 0; if (b.act === 'relever') st.rot = (S.m.get(b.uid).rot || 0) * (1 - e); }
  if (b.k === 'pop') { st.vis = true; const z = b.v ? e : 1 - e; st.pop = Math.max(.02, z * (1 + Math.sin(z * Math.PI) * .15)); st.etinc = q; }
  if (b.k === 'size') st.s = lerp(st.s, clamp(st.s * b.v, .25, 4), e);
  if (['expr', 'hold', 'fx', 'ride'].includes(b.k) && q > .4) appliquer(V, b);
}
const ease2 = k => k < .12 ? k * k / .24 / .88 : k > .88 ? 1 - (1 - k) * (1 - k) / .24 / .88 : (k - .06) / .88;
function actPose(act, k, D) {
  const r = { dx: 0, dy: 0, rot: 0, sx: 1, arms: null }; if (!act || k == null || k < 0) return r; const p = k / D; if (p >= 1) return r;
  if (act === 'danser') { const s = Math.sin(k * 6), e = Math.min(1, k * 3, (D - k) * 3); r.dx = s * 14 * e; r.rot = s * .1 * e; r.dy = -Math.abs(s) * 14 * e; r.arms = [1.7 + s, 1.7 - s]; }
  if (act === 'sauter') { const s = Math.abs(Math.sin(p * TAU)); r.dy = -s * 120; r.arms = [2.5 * s, 2.5 * s]; }
  if (act === 'saluer') { const e = Math.min(1, p * 6, (1 - p) * 6); r.arms = [.32, lerp(.32, 2.5 + Math.sin(k * 11) * .35, e)]; }
  if (act === 'tourner') { const s = Math.cos(p * TAU * 2); r.sx = Math.abs(s) < .12 ? .12 * (s < 0 ? -1 : 1) : s; }
  if (act === 'tomber') { const e = p < .5 ? (p / .5) ** 2 : 1, b = p > .5 ? Math.sin((p - .5) / .5 * Math.PI) : 0; r.rot = e * 1.5 - b * .12; r.dy = -b * 22; r.arms = [1.6 * Math.min(1, p * 3), 1.6 * Math.min(1, p * 3)]; }
  if (act === 'trembler') { r.dx = Math.sin(k * 55) * 5; r.arms = [.9, .9]; } return r;
}
/* transformation complète d'un élément à l'écran */
function pose(st) { const ap = actPose(st.act, st.actT, ACTS[st.act]?.[1] || 1), rot = (st.rot || 0) + ap.rot, dir = st.flip ? -1 : 1; return { ap, rot, dir, x: st.x + ap.dx * st.s, y: st.y + ap.dy * st.s - Math.abs(Math.sin(rot)) * 30 * st.s, sc: st.s * (st.pop ?? 1) }; }
function tete(it, S) { // centre du visage dans le décor, sommet du crâne et taille
  let st = S.m.get(it.uid), f = cfgOf(it.ref), place = 0; const d = chauffeur(S, st); if (d) { st = d; place = 1; } const P = pose(st); let ox = 0, oy = 0, k = 1;
  if (f && VEHIC[st.ride]) { const v = VEHIC[st.ride], q = siege(st.ride, f, place); ox = q.x; oy = q.y - (v.vol || 0); k = q.k; }
  const sz = f ? (f.size || 1) * k : 1, b = boxOf(it), pt = h => { const a = P.rot * P.dir, x = ox * P.dir * P.sc, y = (oy - h) * P.sc; return { x: P.x + x * Math.cos(a) - y * Math.sin(a), y: P.y + x * Math.sin(a) + y * Math.cos(a) }; };
  return f ? { ...pt(hTete(f) * sz), haut: pt(236 * sz), r: 62 * sz * P.sc, st } : { ...pt(b.h * .5), haut: pt(b.h), r: b.h * .36 * P.sc, st };
}
function camCible(sc, S, cam) {
  const plein = { x: W / 2, y: H / 2, z: 1 }; if (!cam || !cam.plan || cam.plan === 'large') return plein; let x0, y0, x1, y1;
  const cadre = (it, visage) => { const t = tete(it, S), st = t.st, h = visage ? t.r * 3 : boxOf(it, st).h * st.s, w = visage ? t.r * 3 : boxOf(it, st).w * st.s; if (visage) return [t.x - w / 2, t.y - h / 2, t.x + w / 2, t.y + h / 2]; const f = Math.abs(st.rot) > .7; return f ? [Math.min(t.x, st.x) - 80 * st.s, st.y - 170 * st.s, Math.max(t.x, st.x) + 80 * st.s, st.y + 20] : [st.x - w / 2, st.y - h, st.x + w / 2, st.y + 12]; };
  const l = cam.plan === 'groupe' ? sc.items.filter(i => cfgOf(i.ref) && S.m.get(i.uid)?.vis) : [itemIn(sc, cam.uid)].filter(i => i && S.m.get(i.uid)); if (!l.length) return plein;
  l.forEach(i => { const b = cadre(i, cam.plan === 'gros'); if (x0 == null) [x0, y0, x1, y1] = b; else { x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); } });
  const z = clamp(Math.min(W * .86 / (x1 - x0), H * (cam.plan === 'gros' ? .92 : .84) / (y1 - y0)), 1, 7); return { x: clamp((x0 + x1) / 2, W / 2 / z, W - W / 2 / z), y: clamp((y0 + y1) / 2, H / 2 / z, H - H / 2 / z), z };
}
function drawItem(c, it, st, o) { // o : {t, mouth, alpha, amis}
  const f = cfgOf(it.ref), h = parseInt(it.uid.slice(-3), 36) % 100 / 10, P = pose(st), ap = P.ap, t = o.t; c.save(); c.globalAlpha *= (o.alpha ?? 1);
  c.translate(P.x, P.y); c.rotate(P.rot * P.dir); c.scale(P.sc * ap.sx * (it.ref.k === 't' ? 1 : P.dir), P.sc); c.lineJoin = 'round';
  const pp = (it, st, m) => { const h = parseInt(it.uid.slice(-3), 36) % 100 / 10; return { t: t + h, walk: st.walk, wp: st.wp, run: st.run, expr: st.expr, mouth: m || 0, blink: (t + h) % 3.7 < .13, arms: actPose(st.act, st.actT, ACTS[st.act]?.[1] || 1).arms || (st.rot > .5 ? [1.6, 1.6] : null), hold: st.hold, noShadow: ap.dy < -40 || P.rot > .5 }; };
  if (f) { const p = pp(it, st, o.mouth); if (VEHIC[st.ride]) drawVehicule(c, st.ride, [{ f, p }, ...(o.amis || []).map(a => ({ f: cfgOf(a.it.ref), p: pp(a.it, a.st, a.m) }))], t + h, st.wp); else drawPerso(c, f, p); }
  else if (it.ref.k === 'o') { const ob = OBJETS[it.ref.id]; if (o.mouth) c.scale(1 + o.mouth * .04, 1 - o.mouth * .05); ob && ob.d(c, { nuit: o.nuit, t: t + h, walk: st.walk, wp: st.wp }); }
  else if (it.ref.k === 't') { c.font = TFONT; c.textAlign = 'center'; c.lineWidth = 16; c.strokeStyle = '#17324d'; c.strokeText(it.ref.text, 0, -28); c.fillStyle = it.ref.color || '#ffc93c'; c.fillText(it.ref.text, 0, -28); }
  else { const im = imgOf(it.ref.a); if (st.walk) c.rotate(Math.sin(st.wp) * .05 * st.walk); if (o.mouth) c.scale(1 + o.mouth * .04, 1 - o.mouth * .06); if (im) c.drawImage(im, -120 * im.width / im.height, -240, 240 * im.width / im.height, 240); }
  if (st.etinc > 0 && st.etinc < 1) { const b = boxOf(it, st); for (let i = 0; i < 9; i++) star(c, Math.cos(i * .7) * b.w * (.3 + st.etinc * .5), -b.h / 2 + Math.sin(i * .7) * b.h * (.25 + st.etinc * .4), 15 * (1 - st.etinc) + 3, '#ffe27a', 0, i); }
  c.restore();
}
/* o : {t, mouths, cam, bulle, over, editeur} */
function rendre(c, sc, S, o) {
  let cam = { x: W / 2, y: H / 2, z: 1 }; if (o.cam) { cam = camCible(sc, S, S.cam); if (S.cam2) { const b = camCible(sc, S, S.cam2), k = S.camK; cam = { x: lerp(cam.x, b.x, k), y: lerp(cam.y, b.y, k), z: Math.exp(lerp(Math.log(cam.z), Math.log(b.z), k)) }; } }
  c.save(); c.translate(W / 2, H / 2); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y); const nuit = S.meteo2 ? lerp(+(S.meteo === 'nuit'), +(S.meteo2 === 'nuit'), S.meteoK) : +(S.meteo === 'nuit'); drawDecor(c, sc.bg, o.t, imgOf, defilable(sc.bg) ? S.off : 0, nuit);
  const met = a => { const k = S.meteo2 ? S.meteoK : 0; if (S.meteo2 !== S.meteo) drawMeteo(c, S.meteo, o.t, 1 - k, a, sc.bg); if (S.meteo2) drawMeteo(c, S.meteo2, o.t, S.meteo2 === S.meteo ? 1 : k, a, sc.bg); }; met(true);
  for (const it of sc.items) {
    let st = S.m.get(it.uid); if (!st) continue; if (!st.vis) { if (o.editeur) drawItem(c, it, st, { t: 0, alpha: .28 }); continue; } if (cfgOf(it.ref) && chauffeur(S, st)) continue;
    if (S.off && it.ref.k === 'o' && !CIEL.includes(it.ref.id) && !st.walk) { const P = W + 520; st = { ...st, x: (((st.x - S.off + 260) % P) + P) % P - 260 }; }
    const amis = VEHIC[st.ride] ? sc.items.filter(a => { const s = S.m.get(a.uid); return s && s.vis && s.ride === 'avec:' + it.uid && cfgOf(a.ref); }).slice(0, 1).map(a => ({ it: a, st: S.m.get(a.uid), m: o.mouths?.[a.uid] })) : null;
    drawItem(c, it, st, { t: o.t, mouth: o.mouths?.[it.uid], amis, nuit: nuit > .5 || sc.bg.k === 'nuit' });
  }
  for (const it of sc.items) { const st = S.m.get(it.uid); if (!st?.vis || !st.fx || !cfgOf(it.ref) && it.ref.k !== 'i') continue; const q = tete(it, S); c.save(); c.translate(q.haut.x, Math.min(q.haut.y, q.y - q.r * .8)); const k = q.r / 62; c.scale(k, k); drawEffet(c, st.fx, o.t, st.rot > .5 ? 60 : 190); c.restore(); }
  met(false); if (!o.over) { c.restore(); papier(c); } else { papier(c); o.over(c); c.restore(); } if (o.bulle) drawBulle(c, sc, o.bulle, S, cam);
}
function wrap(c, text, max) { const out = []; for (const para of String(text).split('\n')) { let l = ''; for (let w of para.split(/\s+/)) { while (c.measureText(w).width > max && w.length > 1) { let n = w.length; while (n > 1 && c.measureText(w.slice(0, n)).width > max) n--; if (l) { out.push(l); l = ''; } out.push(w.slice(0, n)); w = w.slice(n); } const q = l ? l + ' ' + w : w; if (c.measureText(q).width > max && l) { out.push(l); l = w; } else l = q; } out.push(l); } return out; }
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
class Lecteur { // o : {from, only, debut, fin, dest, muet, onEnd}
  constructor(film, canvas, o = {}) { Object.assign(this, { film, cv: canvas, c: canvas.getContext('2d'), o, i: o.from || 0, last: o.only ? o.from : film.scenes.length - 1, dead: false }); }
  async prepare() { for (const s of this.film.scenes) { for (const b of s.bricks) if (b.kind === 'rec') try { await loadSon(b.a); } catch (e) { } for (const x of [s.bg.a, ...s.items.map(i => i.ref.a)]) if (x) { imgOf(x); await imgs.get(x).p; } } }
  start() {
    this.dests = AC ? [AC.destination] : []; if (this.o.dest) this.dests.push(this.o.dest); this.mus = new Musique(this.film.music, this.dests); this.amb = new Ambiance(this.dests); this.snap = document.createElement('canvas'); this.snap.width = this.cv.width; this.snap.height = this.cv.height;
    this.t0 = this.tp = performance.now(); this.enter(this.t0); const f = n => { if (this.dead) return; try { this.frame(n); } catch (e) { console.error(e); return this.stop(); } this.raf = requestAnimationFrame(f); }; this.raf = requestAnimationFrame(f);
  }
  enter(now) {
    const s = this.sc = this.film.scenes[this.i], first = this.i === (this.o.from || 0), n = first ? this.o.debut || 0 : 0; this.s0 = now; this.S = etatApres(s, n); this.bi = n; this.run = []; this.vit = 0;
    this.trans = first ? 'coupe' : s.trans && s.trans !== 'auto' ? s.trans : 'fondu'; this.td = this.trans === 'coupe' ? 0 : .8; if (this.td) this.snap.getContext('2d').drawImage(this.cv, 0, 0); this.next = this.td + (s.bricks.length ? .5 : 2.4); this.finS = null;
  }
  lance(b, lt) {
    const r = { b, t0: lt, D: dureeB(b, this.S) }; if (b.k === 'say') { r.D = 2;
      if (b.kind === 'rec') { const s = sons.get(b.a); if (!s) r.D = .1; else { const n = AC.createBufferSource(); n.buffer = s.buf; this.dests.forEach(d => n.connect(d)); n.start(); r.src = n; r.env = s.env; r.at = AC.currentTime; r.D = s.buf.duration + .15; } }
      else if (b.kind === 'synth') { r.est = dureeTexte(b.text, b.v.rate); const muet = () => { r.muet = true; r.on = true; r.D = lt2() - r.t0 + r.est; }, lt2 = () => (performance.now() - this.s0) / 1000; if (this.o.muet || !synthe() || this.run.some(x => x.b.kind === 'synth' && !x.muet)) { r.muet = true; r.on = true; r.D = r.est; } else { r.D = r.est * 2.4 + 5; r.muetFn = muet; parler(b.text, b.v, { start: () => r.on = true, end: ok => { if (ok || r.on) r.done = true; else muet(); } }); } }
      else r.D = clamp((b.text || '').length / 13 + 1.2, 1.8, 12); }
    this.run.push(r);
  }
  frame(now) {
    const lt = (now - this.s0) / 1000, t = (now - this.t0) / 1000, dt = Math.min(.1, (now - this.tp) / 1000), B = this.sc.bricks, S = this.S; this.tp = now;
    for (const r of [...this.run]) { if (r.muetFn && !r.on && !r.muet && lt - r.t0 > 1.8) r.muetFn(); if (r.done || lt - r.t0 >= r.D) { if (r.b.kind === 'synth' && !r.done && !r.muet) taire(); appliquer(S, r.b); this.run.splice(this.run.indexOf(r), 1); if (!this.run.length) this.next = lt + (r.b.k === 'say' ? .25 : .08); } }
    if (!this.run.length && lt >= this.next) { if (this.bi < B.length && (this.o.fin == null || this.bi < this.o.fin)) { do this.lance(B[this.bi++], lt); while (this.bi < B.length && B[this.bi].avec); } else this.finS ??= lt + .9; }
    const V = copie(S), m = {}; let bulle = null, parle = false;
    for (const r of this.run) { const b = r.b, k = lt - r.t0; if (b.k !== 'say') { animer(V, S, b, k, r.D); continue; } if (b.kind !== 'bulle') parle = true; if (b.uid) m[b.uid] = r.env ? r.env[Math.floor((AC.currentTime - r.at) * 30)] || 0 : r.on ? clamp(Math.abs(Math.sin(k * 11)) * .75 + Math.sin(k * 23) * .25, 0, 1) : 0; if (b.text && (b.kind === 'bulle' || r.muet || this.film.subs)) bulle = b; }
    /* décor qui défile : tout le monde avance sur place */
    const d = S.def && defilable(this.sc.bg) ? S.def : null; this.vit += clamp((d ? DEFIL[d.v] * d.dir : 0) - this.vit, -900 * dt, 900 * dt); S.off += this.vit * dt; V.off = S.off;
    if (Math.abs(this.vit) > 8) for (const it of this.sc.items) { const st = S.m.get(it.uid), v = V.m.get(it.uid); if (!cfgOf(it.ref) && it.ref.k !== 'i' || v.walk) continue; if (st.rot) { v.x = st.x -= this.vit * dt; continue; } st.wp += Math.abs(this.vit) * dt / (20 * st.s); v.wp = st.wp; if (!v.act) { v.walk = Math.min(1, Math.abs(this.vit) / 200); v.run = Math.abs(this.vit) > 420; } v.flip = st.flip = this.vit < 0; }
    this.mus.tick(parle); this.amb.tick(S.meteo, t, [...V.m.values()].some(x => x.vis && x.fx === 'nuage'));
    const c = this.c, k = this.cv.width / W; c.setTransform(k, 0, 0, k, 0, 0); c.globalAlpha = 1; rendre(c, this.sc, V, { t, mouths: m, cam: true, bulle });
    if (lt < this.td) { const q = ease(lt / this.td); c.save(); if (this.trans === 'volet') { c.beginPath(); c.rect(W * q, 0, W, H); c.clip(); } else c.globalAlpha = 1 - q; c.drawImage(this.snap, 0, 0, W, H); if (this.trans === 'volet') box(c, W * q, 0, 8, H, '#fff'); c.restore(); }
    if (this.finS != null && lt >= this.finS) { if (this.i >= this.last) return this.stop(true); this.i++; this.enter(now); }
  }
  stop(fini) { if (this.dead) return; this.dead = true; cancelAnimationFrame(this.raf); for (const r of this.run) try { r.src?.stop(); } catch (e) { } taire(); this.mus?.stop(); this.amb?.stop(); this.o.onEnd?.(!!fini); }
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
