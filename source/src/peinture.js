'use strict';
/* ===== Peinture : la gouache. Pas de contour, des touches de pinceau, des bords irréguliers, du papier ===== */
const W = 1280, H = 720, SOL = 620, TAU = Math.PI * 2;
let VENT = .85; // force du vent, réglée par le décor : 0 à l'intérieur (voir ventDe)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
function rng(s) { return () => (s = s * 16807 % 2147483647) / 2147483647; }
const rvbCache = new Map();
function rvb(col) { // couleur vers [r, v, b], ou null si transparente
  let v = rvbCache.get(col); if (v !== undefined) return v; v = null;
  if (typeof col === 'string') {
    if (col[0] === '#') { let h = col.slice(1); if (h.length === 3) h = [...h].map(x => x + x).join(''); if (h.length === 6) { const n = parseInt(h, 16); if (!isNaN(n)) v = [n >> 16, n >> 8 & 255, n & 255]; } }
    else if (col.startsWith('rgb(')) v = col.match(/\d+/g).map(Number);
  }
  if (rvbCache.size > 3000) rvbCache.clear(); rvbCache.set(col, v); return v;
}
const shadeCache = new Map();
function shade(col, k) { // k<0 vers le prune, k>0 vers le crème : jamais de gris
  const key = col + '|' + k; let s = shadeCache.get(key); if (s) return s; const c = rvb(col) || [136, 136, 136], t = k > 0 ? [255, 244, 214] : [52, 30, 72], a = Math.abs(k);
  s = 'rgb(' + c.map((v, i) => Math.round(v + (t[i] - v) * a)).join(',') + ')'; if (shadeCache.size > 3000) shadeCache.clear(); shadeCache.set(key, s); return s;
}
/* la palette du peintre : chaque couleur est un peu adoucie et réchauffée */
let brut = false;
const G = col => col; // les couleurs restent franches, comme sur les personnages

/* ---------- Touches de pinceau : une image répétée, posée dans le sens de la forme ---------- */
let TOUCHE = null, GRAIN = null; const motifs = new WeakMap();
function toucheImg() {
  if (TOUCHE) return TOUCHE; const S = 512, k = document.createElement('canvas'); k.width = k.height = S; const c = k.getContext('2d'), r = rng(23); c.lineCap = 'round';
  for (let i = 0; i < 300; i++) {
    const clair = r() < .55, x = r() * S, y = r() * S, l = 45 + r() * 110, w = 5 + r() * r() * 30, d = (r() - .5) * 26, a = (r() - .5) * .3; c.strokeStyle = clair ? `rgba(255,241,205,${.04 + r() * .1})` : `rgba(84,40,66,${.03 + r() * .065})`; c.lineWidth = w;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (x + ox < -160 || x + ox > S + 160 || y + oy < -90 || y + oy > S + 90) continue; c.beginPath(); c.moveTo(x + ox - l, y + oy - a * l); c.quadraticCurveTo(x + ox, y + oy + d, x + ox + l, y + oy + a * l); c.stroke(); }
  } return TOUCHE = k;
}
function motif(c, img, id) { let m = motifs.get(c); if (!m) motifs.set(c, m = {}); return m[id] || (m[id] = c.createPattern(img, 'repeat')); }
function touches(c, col, ang = .3, k = .5, a = 1) { if (brut) a *= .42; // repeint la forme en cours avec les traces de pinceau
  const p = motif(c, toucheImg(), 't'), v = rvb(col) || [0, 0, 0]; if (!p) return; const s = Math.sin(ang) * k, q = Math.cos(ang) * k;
  p.setTransform({ a: q, b: s, c: -s, d: q, e: (v[0] * 3 + v[2]) % 251, f: (v[1] * 5 + v[0]) % 239 }); const g = c.globalAlpha; c.globalAlpha = g * a; c.fillStyle = p; c.fill(); c.globalAlpha = g;
}
function papier() { } // l'image reste nette, comme au cinéma
function grain(c) {
  if (!GRAIN) { GRAIN = document.createElement('canvas'); GRAIN.width = GRAIN.height = 256; const d = GRAIN.getContext('2d'), im = d.createImageData(256, 256), r = rng(5); for (let i = 0; i < im.data.length; i += 4) { const v = r(); im.data[i] = v > .5 ? 255 : 60; im.data[i + 1] = v > .5 ? 246 : 38; im.data[i + 2] = v > .5 ? 220 : 60; im.data[i + 3] = Math.abs(v - .5) * 20; } d.putImageData(im, 0, 0); }
  const p = motif(c, GRAIN, 'g'); if (!p) return; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = p; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore();
}

/* ---------- Formes au bord irrégulier ---------- */
const BRUIT = (() => { const r = rng(91), a = []; for (let i = 0; i < 256; i++) a.push(r() - .5); const b = a.map((v, i) => (a[(i + 255) & 255] + 2 * v + a[(i + 1) & 255]) / 4 * 2.4); return b; })();
let graine = 7;
function trace(c, q, ferme, amp) { // q : points rapprochés
  if (!brut) amp *= .18;
  const s = graine, N = q.length; for (let i = 0; i < N; i++) { const u = i * .55, j = u | 0, f = u - j, m = amp * (ferme ? Math.min(1, i / 4, (N - i) / 4) : 1), x = q[i][0] + (BRUIT[(j + s) & 255] * (1 - f) + BRUIT[(j + 1 + s) & 255] * f) * m, y = q[i][1] + (BRUIT[(j + s + 97) & 255] * (1 - f) + BRUIT[(j + 98 + s) & 255] * f) * m; i ? c.lineTo(x, y) : c.moveTo(x, y); } if (ferme) c.closePath();
}
function courbe(p, ferme, n) { // courbe souple qui passe par tous les points
  const o = [], L = p.length, g = i => ferme ? p[(i + L) % L] : p[Math.max(0, Math.min(L - 1, i))];
  for (let i = 0; i < (ferme ? L : L - 1); i++) { const a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, q = []; for (let j = 0; j < b.length; j++) q.push(.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t2 + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t3)); o.push(q); } } if (!ferme) o.push(p[L - 1]); return o;
}
const boiteDe = p => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, y0, x1 - x0, y1 - y0]; };
/* remplit la forme en cours : aplat, volume très doux, puis touches */
const ENCRE = '#4a2a35', TRAIT = 2.4; // épaisseur du contour coloré
function cerner(c, col, w = TRAIT, k = -.42) { const a = c.lineJoin; c.lineJoin = 'round'; c.strokeStyle = ENCRE; c.lineWidth = w * 2; c.stroke(); c.lineJoin = a; }
const mixCache = new Map();
function mixe(a, b, k) { const key = a + b + k; let s = mixCache.get(key); if (s) return s; const u = rvb(a) || [136, 136, 136], v = rvb(b); s = 'rgb(' + u.map((x, i) => Math.round(lerp(x, v[i], k))).join(',') + ')'; if (mixCache.size > 3000) mixCache.clear(); mixCache.set(key, s); return s; }
function peindre(c, col, bb, ang = .9, force = 1, rond = false) { // objets : aplat et contour ; décors (brut) : peinture calme
  const q = rvb(col), m = bb ? Math.min(bb[2], bb[3]) : 0; if (q && m > 9) cerner(c, col, clamp(m / 9, 1, TRAIT)); if (!q || m < 13 || c.globalAlpha < .98) { c.fillStyle = col; c.fill(); return; }
  const [x, y, w, h] = bb, som = mixe(col, '#4a3f9a', .3); let g; // ombre franche : en croissant sur les ronds, en bande sur le reste
  if (rond) { const r = Math.max(w, h); g = c.createRadialGradient(x + w * .36, y + h * .34, 0, x + w * .36, y + h * .34, r); g.addColorStop(.56, col); g.addColorStop(.565, som); }
  else { g = w > h * 1.6 ? c.createLinearGradient(x, y, x, y + h) : c.createLinearGradient(x, y, x + w, y + h * .12); g.addColorStop(.7, col); g.addColorStop(.705, som); } c.fillStyle = g; c.fill();
}
const amp = m => clamp(m / 160, .1, .5);
function tache(c, pts, col, ang, force) { const bb = boiteDe(pts); c.beginPath(); graine = (pts.length * 31 + (rvb(col) || [9])[0]) & 255; trace(c, courbe(pts, true, clamp(Math.round((bb[2] + bb[3]) / pts.length / 3), 3, 9)), true, amp(Math.min(bb[2], bb[3]))); peindre(c, col, bb, ang ?? (bb[3] > bb[2] ? 1.35 : .25), force); }
function tubeTrace(c, pts, n = 9) { // un trait d'épaisseur variable : [x, y, rayon]
  const q = courbe(pts, false, n), l = [], r = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[Math.min(q.length - 1, i + 1)], d = q[Math.max(0, i - 1)], dx = b[0] - d[0], dy = b[1] - d[1], m = Math.hypot(dx, dy) || 1, w = Math.max(.05, a[2]); l.push([a[0] - dy / m * w, a[1] + dx / m * w]); r.push([a[0] + dy / m * w, a[1] - dx / m * w]); }
  const Z = q[q.length - 1], A = q[0], cap = (P, u, v) => { if (P[2] < 1.2) return []; const a0 = Math.atan2(u[1] - P[1], u[0] - P[0]), o = []; for (let i = 1; i < 6; i++) o.push([P[0] + Math.cos(a0 - i * Math.PI / 6) * P[2], P[1] + Math.sin(a0 - i * Math.PI / 6) * P[2]]); return o; };
  const R = r.slice().reverse(), tout = [...l, ...cap(Z, l[l.length - 1]), ...R, ...cap(A, r[0])]; graine = (pts.length * 53) & 255; trace(c, tout, true, clamp(Z[2] / 14, 0, .9)); return boiteDe(tout);
}
function tube(c, pts, col, ang, force) { c.beginPath(); const bb = tubeTrace(c, pts); if (ang == null) { const a = pts[0], b = pts[pts.length - 1]; ang = Math.atan2(b[1] - a[1], b[0] - a[0]); } peindre(c, col, bb, ang, force); }
const trait = (c, pts, col) => { c.beginPath(); tubeTrace(c, pts, 6); c.fillStyle = G(col); c.fill(); }; // petit trait de pinceau
const effile = (c, pts, w, col) => trait(c, pts.map((p, i) => [p[0], p[1], i && i < pts.length - 1 ? w : w * .3]), col);
const plat = (c, pts, col) => { c.beginPath(); graine = 11; trace(c, courbe(pts, true, 6), true, .6); c.fillStyle = G(col); c.fill(); };

/* ---------- Formes de base, utilisées par les objets, véhicules et décors ---------- */
function rrPath(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
const ink = (c, col, lw, bb) => peindre(c, col, bb || [-60, -120, 120, 120], .9); // forme libre déjà tracée
function ell(c, x, y, rx, ry, col, lw, rot = 0) {
  rx = Math.abs(rx); ry = Math.abs(ry); const n = clamp(Math.round((rx + ry) / 2.2), 10, 60), q = [], C = Math.cos(rot), S = Math.sin(rot); for (let i = 0; i < n; i++) { const a = i / n * TAU, u = Math.cos(a) * rx, v = Math.sin(a) * ry; q.push([x + u * C - v * S, y + u * S + v * C]); }
  c.beginPath(); graine = Math.round(rx * 7 + ry * 3) & 255; trace(c, q, true, Math.min(rx, ry) < 5 ? .3 : amp(2 * Math.min(rx, ry))); const m = Math.max(rx, ry); peindre(c, col, [x - m, y - m, 2 * m, 2 * m], 0, 1, true);
}
function pointsRR(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2); const q = [], pas = 7, cote = (a, b, d, e) => { const n = Math.max(1, Math.round(Math.hypot(d - a, e - b) / pas)); for (let i = 0; i < n; i++) q.push([lerp(a, d, i / n), lerp(b, e, i / n)]); }, coin = (X, Y, a) => { const n = r > 4 ? 5 : 2; for (let i = 0; i < n; i++) { const t = a + i / n * Math.PI / 2; q.push([X + Math.cos(t) * r, Y + Math.sin(t) * r]); } };
  cote(x + r, y, x + w - r, y); coin(x + w - r, y + r, -Math.PI / 2); cote(x + w, y + r, x + w, y + h - r); coin(x + w - r, y + h - r, 0); cote(x + w - r, y + h, x + r, y + h); coin(x + r, y + h - r, Math.PI / 2); cote(x, y + h - r, x, y + r); coin(x + r, y + r, Math.PI); return q;
}
/* plusieurs ronds qui ne font qu'une seule forme : contour d'abord, remplissage ensuite */
function grappe(c, ronds, col) { for (const f of [1, 0]) { c.fillStyle = f ? ENCRE : mixe(col, '#4a3f9a', .28); for (const [x, y, r] of ronds) { c.beginPath(); c.arc(x, y, r + f * TRAIT, 0, TAU); c.fill(); } } c.fillStyle = col; c.save(); const P = new Path2D(); for (const [x, y, r] of ronds) { P.moveTo(x + r, y); P.arc(x, y, r, 0, TAU); } c.clip(P); for (const [x, y, r] of ronds) { c.beginPath(); c.arc(x - r * .16, y - r * .2, r * .94, 0, TAU); c.fill(); } c.restore(); }
function rr(c, x, y, w, h, r, col) { c.beginPath(); graine = Math.round(w * 3 + h * 5) & 255; trace(c, pointsRR(x, y, w, h, Math.max(r, Math.min(w, h) * .12)), true, amp(Math.min(w, h))); peindre(c, col, [x, y, w, h], h > w * 1.2 ? 1.5 : .08); }
function poly(c, pts, col) { const q = []; pts.forEach((p, i) => { const b = pts[(i + 1) % pts.length], n = Math.max(1, Math.round(Math.hypot(b[0] - p[0], b[1] - p[1]) / 7)); for (let k = 0; k < n; k++) q.push([lerp(p[0], b[0], k / n), lerp(p[1], b[1], k / n)]); }); const bb = boiteDe(pts); c.beginPath(); graine = (pts.length * 29) & 255; trace(c, q, true, amp(Math.min(bb[2], bb[3]))); peindre(c, col, bb, bb[3] > bb[2] ? 1.3 : .2); }
const boule = (c, x, y, r, col) => ell(c, x, y, r, r, col);
const reflet = () => { }; // la gouache ne brille pas
const ombre = (c, rx, ry) => { c.save(); c.globalAlpha *= .3; c.beginPath(); graine = 3; const q = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; q.push([Math.cos(a) * rx, Math.sin(a) * ry]); } trace(c, q, true, 2.5); c.fillStyle = '#2b3a4a'; c.fill(); c.restore(); };
function bloc(c, x, y, w, h, d, col, r = 3) { poly(c, [[x, y + 1], [x + d, y - d * .7], [x + w + d, y - d * .7], [x + w, y + 1]], shade(col, .24)); poly(c, [[x + w - 1, y], [x + w + d, y - d * .7], [x + w + d, y + h - d * .7], [x + w - 1, y + h]], shade(col, -.24)); rr(c, x, y, w, h, r, col); }
const dot = (c, x, y, r, col) => { if (r > 6 && rvb(col)) return ell(c, x, y, r, r, col); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = G(col); c.fill(); };
const remplir = (c, col, ang = .25, k = .8) => { c.fillStyle = col; c.fill(); };
const box = (c, x, y, w, h, col) => { if (rvb(col) && Math.min(w, h) > 26) { c.beginPath(); c.rect(x, y, w, h); peindre(c, col, [x, y, w, h], h > w * 1.3 ? 1.5 : .06, .8); } else { c.fillStyle = G(col); c.fillRect(x, y, w, h); } };
function limb(c, x1, y1, x2, y2, w, col, bx = 0, by = 0) { tube(c, [[x1, y1, w / 2 + 1], [(x1 + x2) / 2 + bx / 2, (y1 + y2) / 2 + by / 2, w / 2 + 1.5], [x2, y2, w / 2]], col); }
function star(c, x, y, r, col, lw, rot = 0) {
  const p = []; for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .5 : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); }
  if (r > 12) return poly(c, p, col); c.beginPath(); p.forEach((a, i) => i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1])); c.closePath(); c.fillStyle = G(col); c.fill();
}
function heart(c, x, y, r, col) { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.6, y - r * .1, x - r * .8, y - r * 1.2, x, y - r * .35); c.bezierCurveTo(x + r * .8, y - r * 1.2, x + r * 1.6, y - r * .1, x, y + r); c.closePath(); peindre(c, col, [x - r, y - r, 2 * r, 2 * r]); }

/* ---------- Le décor peint : bords tremblés et palette adoucie, calculés une seule fois ---------- */
let VAGUE = null;
function vague() { if (VAGUE) return VAGUE; const S = 256, a = new Float32Array(S * S), r = rng(44); for (const [n, p] of [[16, .6], [48, .3], [128, .14]]) { const g = Array.from({ length: n * n }, () => r() - .5), e = S / n; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / e, v = y / e, i = u | 0, j = v | 0, s = t => t * t * (3 - 2 * t), f = s(u - i), h = s(v - j), q = (I, J) => g[(J % n) * n + I % n]; a[y * S + x] += p * ((q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - h) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * h); } } return VAGUE = a; }
function gouache(cv, force = 7, sansPalette) {
  const x = cv.getContext('2d'), w = cv.width, h = cv.height, src = x.getImageData(0, 0, w, h), S = new Uint32Array(src.data.buffer), out = x.createImageData(w, h), D = out.data, B = src.data, n = vague();
  for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o += 4) {
    const k = ((j >> 1 & 255) << 8) + (i >> 1 & 255), X = i + n[k] * force, Y = j + n[(k + 25700) & 65535] * force, xi = X < 0 ? 0 : X > w - 2 ? w - 2 : X | 0, yi = Y < 0 ? 0 : Y > h - 2 ? h - 2 : Y | 0, p = yi * w + xi, a = S[p];
    let r, v, b, t; if (a === S[p + 1] && a === S[p + w] && a === S[p + w + 1]) { const q = p << 2; r = B[q]; v = B[q + 1]; b = B[q + 2]; t = B[q + 3]; }
    else { const u = Math.min(1, Math.max(0, X - xi)), z = Math.min(1, Math.max(0, Y - yi)), q = p << 2, m = q + 4, e = q + w * 4, f = e + 4, wa = (1 - u) * (1 - z) * B[q + 3], wb = u * (1 - z) * B[m + 3], wc = (1 - u) * z * B[e + 3], wd = u * z * B[f + 3]; t = wa + wb + wc + wd; if (t > 0) { r = (B[q] * wa + B[m] * wb + B[e] * wc + B[f] * wd) / t; v = (B[q + 1] * wa + B[m + 1] * wb + B[e + 1] * wc + B[f + 1] * wd) / t; b = (B[q + 2] * wa + B[m + 2] * wb + B[e + 2] * wc + B[f + 2] * wd) / t; } else r = v = b = 0; }
    if (sansPalette) { D[o] = r; D[o + 1] = v; D[o + 2] = b; D[o + 3] = t; continue; } const l = .3 * r + .59 * v + .11 * b; D[o] = (l + (r - l) * .92) * .97 + 9; D[o + 1] = (l + (v - l) * .92) * .955 + 8; D[o + 2] = (l + (b - l) * .92) * .88 + 10; D[o + 3] = t;
  } x.putImageData(out, 0, 0);
}
