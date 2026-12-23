/* ===== Dessins de l'enfant : détourer, repeindre à la gouache, faire bouger. Tout se passe sur l'appareil. ===== */
const dessins = new Map(); // objets et décors dessinés : { id:'d_…', sorte, name, a: image peinte, brut: image de travail }
const toile = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
const ctx2 = k => k.getContext('2d', { willReadFrequently: true });

/* ---------- Détourer une photo : enlève le fond qui touche les bords ---------- */
function detourer(src, tol = 1) {
  const w = src.width, h = src.height, out = toile(w, h), x = ctx2(out); x.drawImage(src, 0, 0); const im = x.getImageData(0, 0, w, h), D = im.data, N = w * h; if (D[3] < 20 && D[(N - 1) * 4 + 3] < 20) return out; // déjà détouré
  const bord = []; for (let i = 0; i < w; i += 6) bord.push(i, i + (h - 1) * w); for (let j = 0; j < h; j += 6) bord.push(j * w, j * w + w - 1);
  const med = k => { const l = bord.map(p => D[p * 4 + k]).sort((a, b) => a - b); return l[l.length >> 1]; }, m = [med(0), med(1), med(2)], papier = Math.min(...m) > 95 && Math.max(...m) - Math.min(...m) < 60; let gain = null; const G0 = 20;
  if (papier) { // feuille de papier : on efface les ombres en cherchant le blanc de chaque zone
    const cell = new Float32Array(G0 * G0), cw = w / G0, ch = h / G0; for (let b = 0; b < G0; b++) for (let a = 0; a < G0; a++) { const l = []; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const p = (((b + (j + .5) / 8) * ch | 0) * w + ((a + (i + .5) / 8) * cw | 0)) * 4; l.push(.3 * D[p] + .59 * D[p + 1] + .11 * D[p + 2]); } l.sort((u, v) => u - v); cell[b * G0 + a] = l[54]; }
    let c = cell; for (let n = 0; n < 3; n++) { const q = c.slice(); for (let b = 0; b < G0; b++) for (let a = 0; a < G0; a++) for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const A1 = a + u, B1 = b + v; if (A1 >= 0 && B1 >= 0 && A1 < G0 && B1 < G0) q[b * G0 + a] = Math.max(q[b * G0 + a], c[B1 * G0 + A1] * (n ? .97 : 1)); } c = q; } gain = c;
    for (let j = 0, p = 0; j < h; j++) for (let i = 0; i < w; i++, p += 4) { const u = clamp(i / cw - .5, 0, G0 - 1.001), v = clamp(j / ch - .5, 0, G0 - 1.001), a = u | 0, b = v | 0, f = u - a, g = v - b, k = (gain[b * G0 + a] * (1 - f) + gain[b * G0 + a + 1] * f) * (1 - g) + (gain[(b + 1) * G0 + a] * (1 - f) + gain[(b + 1) * G0 + a + 1] * f) * g, z = 238 / Math.max(60, k); D[p] *= z; D[p + 1] *= z; D[p + 2] *= z; }
    m[0] = med(0); m[1] = med(1); m[2] = med(2);
  }
  const T = (papier ? 46 : 52) * tol, pas = 20 * Math.sqrt(tol), fond = new Uint8Array(N), pile = new Int32Array(N); let n = 0; const proche = p => { const q = p * 4; return Math.abs(D[q] - m[0]) * .8 + Math.abs(D[q + 1] - m[1]) + Math.abs(D[q + 2] - m[2]) * .7 < T * 1.6; };
  const ok = (p, de) => { if (fond[p]) return; if (!proche(p)) { if (papier || de < 0) return; const a = p * 4, b = de * 4; if (Math.abs(D[a] - D[b]) + Math.abs(D[a + 1] - D[b + 1]) + Math.abs(D[a + 2] - D[b + 2]) > pas * .4) return; } fond[p] = 1; pile[n++] = p; };
  for (let i = 0; i < w; i++) { ok(i, -1); ok((h - 1) * w + i, -1); } for (let j = 0; j < h; j++) { ok(j * w, -1); ok(j * w + w - 1, -1); }
  while (n) { const p = pile[--n], i = p % w; if (i) ok(p - 1, p); if (i < w - 1) ok(p + 1, p); if (p >= w) ok(p - w, p); if (p < N - w) ok(p + w, p); }
  /* garde les vrais morceaux, jette les poussières */
  const vu = new Int32Array(N), tailles = [0]; for (let s = 0; s < N; s++) if (!fond[s] && !vu[s]) { const id = tailles.length; let t = 0; n = 0; vu[s] = id; pile[n++] = s; while (n) { const p = pile[--n], i = p % w; t++; for (const q of [i ? p - 1 : -1, i < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < N && !fond[q] && !vu[q]) { vu[q] = id; pile[n++] = q; } } tailles.push(t); }
  const max = Math.max(...tailles), min = Math.max(N * .0006, max * .012), A = new Uint8Array(N); for (let p = 0; p < N; p++) A[p] = !fond[p] && tailles[vu[p]] >= min ? 255 : 0;
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const p = j * w + i, s = A[p - 1] + A[p + 1] + A[p - w] + A[p + w] + A[p] * 2; D[p * 4 + 3] = A[p] ? Math.max(0, s / 6 * 1.6 - 153) | 0 : 0; } for (let i = 0; i < w; i++) D[i * 4 + 3] = D[((h - 1) * w + i) * 4 + 3] = 0; for (let j = 0; j < h; j++) D[j * w * 4 + 3] = D[(j * w + w - 1) * 4 + 3] = 0;
  x.putImageData(im, 0, 0); return out;
}
/* ---------- Peindre : simplifie une photo en aplats (filtre de Kuwahara) ---------- */
function aplats(cv, R = 5) {
  const w = cv.width, h = cv.height, x = ctx2(cv), im = x.getImageData(0, 0, w, h), D = im.data, L = w + 1, I = [0, 1, 2, 3, 4].map(() => new Float64Array(L * (h + 1)));
  for (let j = 0, p = 0; j < h; j++) { const s = [0, 0, 0, 0, 0]; for (let i = 0; i < w; i++, p += 4) { const a = D[p + 3] / 255, l = .3 * D[p] + .59 * D[p + 1] + .11 * D[p + 2]; s[0] += D[p] * a; s[1] += D[p + 1] * a; s[2] += D[p + 2] * a; s[3] += l * l * a; s[4] += a; const q = (j + 1) * L + i + 1; for (let k = 0; k < 5; k++) I[k][q] = I[k][q - L] + s[k]; } }
  for (let j = 0, p = 0; j < h; j++) for (let i = 0; i < w; i++, p += 4) {
    if (!D[p + 3]) continue; let best = 1e18, r = D[p], v = D[p + 1], b = D[p + 2];
    for (let k = 0; k < 4; k++) { const x0 = Math.max(0, k & 1 ? i : i - R), x1 = Math.min(w, (k & 1 ? i + R : i) + 1), y0 = Math.max(0, k & 2 ? j : j - R), y1 = Math.min(h, (k & 2 ? j + R : j) + 1), a = y0 * L + x0, c = y0 * L + x1, d = y1 * L + x0, e = y1 * L + x1, S = q => I[q][e] - I[q][c] - I[q][d] + I[q][a], n = S(4); if (n < 1) continue; const cr = S(0) / n, cv2 = S(1) / n, cb = S(2) / n, l = .3 * cr + .59 * cv2 + .11 * cb, va = S(3) / n - l * l; if (va < best) { best = va; r = cr; v = cv2; b = cb; } }
    const l = .3 * r + .59 * v + .11 * b; D[p] = l + (r - l) * 1.18; D[p + 1] = l + (v - l) * 1.18; D[p + 2] = l + (b - l) * 1.18;
  } x.putImageData(im, 0, 0);
}
const plein = c => { c.beginPath(); c.rect(0, 0, c.canvas.width, c.canvas.height); };
function peindreImage(src, photo, decor) { // src : toile de travail ; rend une toile peinte
  const w = src.width, h = src.height, o = toile(w, h), x = ctx2(o); if (decor) { x.fillStyle = '#fbf0d9'; x.fillRect(0, 0, w, h); } x.drawImage(src, 0, 0); if (photo) aplats(o, decor ? 6 : 5);
  if (decor) return o; const e = clamp(h / 236 * 2.6, 2, 7);
  /* ombre franche en bas à droite, comme sur les autres personnages, puis contour brun */
  const O = toile(w, h), z = ctx2(O), d = clamp(h * .035, 4, 26); z.drawImage(o, 0, 0); z.globalCompositeOperation = 'destination-out'; z.drawImage(o, -d, -d * .8); z.drawImage(o, -d, -d * .8); z.globalCompositeOperation = 'source-in'; z.fillStyle = '#9a90dc'; z.fillRect(0, 0, w, h); x.save(); x.globalCompositeOperation = 'multiply'; x.drawImage(O, 0, 0); x.restore();
  const S = toile(w, h), y = ctx2(S); for (let i = 0; i < 20; i++) y.drawImage(o, Math.cos(i * TAU / 20) * e, Math.sin(i * TAU / 20) * e); for (let i = 0; i < 3; i++) y.drawImage(S, 0, 0); y.globalCompositeOperation = 'source-atop'; y.fillStyle = ENCRE; y.fillRect(0, 0, w, h); y.globalCompositeOperation = 'source-over'; y.drawImage(o, 0, 0); return S;
}
/* anciens dessins : repeints une seule fois dans le style actuel, à partir de l'original gardé */
const LOOK = 5;
async function repeindre() {
  let n = 0; for (const o of [...chars.values(), ...dessins.values()]) {
    const d = o.cfg ? o.cfg.dessin : o; if (!d || d.look === LOOK || !d.brut) continue; const decor = d.sorte === 'decor';
    try {
      if (d.brut === d.a) { d.look = LOOK; continue; } imgOf(d.brut); await imgs.get(d.brut).p; const im = imgOf(d.brut); if (!im) continue; const k = toile(im.width, im.height); k.getContext('2d').drawImage(im, 0, 0);
      const p = peindreImage(k, d.photo, decor), t = decor ? 'image/jpeg' : 'image/png', b = await new Promise(r => p.toBlob(r, t, .9)); if (!b) continue; const av = d.a, a = await saveBlob(await b.arrayBuffer(), t); imgOf(a); await imgs.get(a).p; d.a = a; d.look = LOOK; touch('chars', o); n++;
      if (o === d) for (const f of films.values()) { let vu = false; for (const s of f.scenes || []) { if (s.bg?.a === av) { s.bg.a = a; vu = true; } for (const i of s.items || []) if (i.ref.a === av) { i.ref.a = a; vu = true; } } if (f.voix?.['i' + av]) { f.voix['i' + a] = f.voix['i' + av]; vu = true; } if (vu) touch('films', f); }
    } catch (e) { console.error(e); } await sleep(30);
  } if (n) refreshThumbs();
}
function rogner(cv, m = 8) { // enlève le vide autour
  const w = cv.width, h = cv.height, D = ctx2(cv).getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (D[(j * w + i) * 4 + 3] > 24) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; } if (x1 < 0) return null;
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(w, x1 + m + 1); y1 = Math.min(h, y1 + m + 1); const o = toile(x1 - x0, y1 - y0); o.getContext('2d').drawImage(cv, -x0, -y0); return o;
}
const enPng = async cv => { const b = await new Promise(r => cv.toBlob(r, 'image/png')); return saveBlob(await b.arrayBuffer(), 'image/png'); };

/* ---------- Le squelette : 7 points posés sur le dessin ---------- */
const POINTS = { T: 'Tête', C: 'Cou', B: 'Ventre', MG: 'Main', MD: 'Main', PG: 'Pied', PD: 'Pied' };
function devinerPoints(cv) { // première proposition, d'après la silhouette
  const w = cv.width, h = cv.height, D = ctx2(cv).getImageData(0, 0, w, h).data, on = (i, j) => D[(j * w + i) * 4 + 3] > 60, ligne = f => { const j = clamp(Math.round(f * h), 0, h - 1); let a = -1, b = -1; for (let i = 0; i < w; i++) if (on(i, j)) { if (a < 0) a = i; b = i; } return a < 0 ? [w * .4, w * .6] : [a, b]; };
  const mil = f => { const [a, b] = ligne(f); return (a + b) / 2; }; let g = [w, .55], d = [-1, .55]; for (let f = .36; f < .74; f += .02) { const [a, b] = ligne(f); if (a < g[0]) g = [a, f]; if (b > d[0]) d = [b, f]; } const p = ligne(.93), q = w * .035, r = (x, y) => [clamp(x, 4, w - 4) / w, y];
  return { T: r(mil(.2), .2), C: r(mil(.39), .39), B: r(mil(.62), .62), MG: r(g[0] + q, g[1]), MD: r(d[0] - q, d[1]), PG: r(lerp(p[0], p[1], .22), .95), PD: r(lerp(p[0], p[1], .78), .95) };
}
const uDess = d => 236 / d.h; // un personnage dessiné fait la même taille que les autres
/* le visage ajouté : chaque œil et la bouche ont leur place exacte sur le dessin (d.face, en part de l'image) */
const FACE = { YG: [-21, -6], YD: [21, -6], BO: [0, 19] }, kFace = d => { const u = uDess(d); return (d.vs || 1) * clamp(Math.hypot((d.pts.T[0] - d.pts.C[0]) * d.w, (d.pts.T[1] - d.pts.C[1]) * d.h) * u / 46, .45, 1.6); };
const faceDe = d => { if (d.face) return d.face; const k = kFace(d) / uDess(d), r = {}; for (const n in FACE) r[n] = [d.pts.T[0] + FACE[n][0] * k / d.w, d.pts.T[1] + FACE[n][1] * k / d.h]; return r; };
function poserVisage(c, f, p, t) { // l'origine de c est le point « Tête »
  const d = f.dessin, k = kFace(d), u = uDess(d) / k, F = faceDe(d), e = n => [(F[n][0] - d.pts.T[0]) * d.w * u - FACE[n][0], (F[n][1] - d.pts.T[1]) * d.h * u - FACE[n][1]]; c.save(); c.scale(k, k); c.translate(-4, -HY - 7); face(c, f, p, { rx: 46, ry: 44, regl: { G: e('YG'), D: e('YD'), B: e('BO'), ty: d.ty || 1, tb: d.tb || 1 } }, t); c.restore();
}
const RIG = new Map();
function rig(f) { // poids de chaque os sur une grille, calculés une seule fois
  const d = f.dessin, im = imgOf(d.a); if (!im) return null; const cle = d.a + JSON.stringify(d.pts); let R = RIG.get(cle); if (R) return R;
  const n = 44, gx = d.w >= d.h ? n : Math.max(8, Math.round(n * d.w / d.h)), gy = d.w >= d.h ? Math.max(8, Math.round(n * d.h / d.w)) : n, k = toile(gx, gy), c = ctx2(k); c.drawImage(im, 0, 0, gx, gy); const A = c.getImageData(0, 0, gx, gy).data, S = new Uint8Array(gx * gy); for (let i = 0; i < S.length; i++) S[i] = A[i * 4 + 3] > 40 ? 1 : 0;
  const P = {}; for (const q in d.pts) P[q] = [d.pts[q][0] * gx, d.pts[q][1] * gy]; const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], ep = mix(P.C, P.B, .14);
  /* là où le membre sort du corps : l'endroit où la forme devient bien plus fine que le ventre */
  const rayon = new Float32Array(gx * gy); for (let y = 0; y < gy; y++) for (let x = 0; x < gx; x++) if (S[y * gx + x]) { let r = 1; for (; r < 14; r++) { let v = 0; for (let k = 0; k < 12; k++) { const X = Math.round(x + Math.cos(k * TAU / 12) * r), Y = Math.round(y + Math.sin(k * TAU / 12) * r); if (X < 0 || Y < 0 || X >= gx || Y >= gy || !S[Y * gx + X]) v++; } if (v > 1) break; } rayon[y * gx + x] = r; }
  const ra = p => rayon[clamp(p[1] | 0, 0, gy - 1) * gx + clamp(p[0] | 0, 0, gx - 1)], gros = Math.max(ra(mix(P.C, P.B, .5)), ra(mix(P.C, P.B, .25)), ra(P.B)), sort = (a, b, min) => { let t = min; while (t < .62 && ra(mix(a, b, t)) > gros * .62) t += .04; return mix(a, b, Math.min(.62, t)); };
  P.EG = sort(ep, P.MG, .14); P.ED = sort(ep, P.MD, .14); P.CG = mix(P.EG, P.MG, .5); P.CD = mix(P.ED, P.MD, .5); P.HG = sort(P.B, P.PG, .16); P.HD = sort(P.B, P.PD, .16); P.GG = mix(P.HG, P.PG, .5); P.GD = mix(P.HD, P.PD, .5);
  const OS = [['C', 'B'], ['C', 'T'], ['EG', 'CG'], ['CG', 'MG'], ['ED', 'CD'], ['CD', 'MD'], ['HG', 'GG'], ['GG', 'PG'], ['HD', 'GD'], ['GD', 'PD']], N = gx * gy, W0 = OS.map(([a, b], o) => {
    const D = new Float32Array(N).fill(1e6), [x0, y0] = P[a], [x1, y1] = P[b], L = Math.hypot(x1 - x0, y1 - y0) || 1, file = []; for (let s = 0; s <= L * 2; s++) { const x = clamp(Math.floor(lerp(x0, x1, s / (L * 2 || 1))), 0, gx - 1), y = clamp(Math.floor(lerp(y0, y1, s / (L * 2 || 1))), 0, gy - 1), i = y * gx + x; if (D[i]) { D[i] = 0; file.push(i); } }
    for (let q = 0; q < file.length && q < N * 14; q++) { const i = file[q], x = i % gx, y = (i / gx) | 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const X = x + u, Y = y + v; if (!u && !v || X < 0 || Y < 0 || X >= gx || Y >= gy) continue; const j = Y * gx + X, e = D[i] + (u && v ? 1.414 : 1) * (S[j] ? 1 : 7); if (e < D[j] - .01) { D[j] = e; file.push(j); } } } return D;
  });
  let Wt = OS.map((_, o) => { const r = new Float32Array(N); for (let i = 0; i < N; i++) { let s = 0, m = 0; for (let q = 0; q < OS.length; q++) { const v = 1 / Math.pow(W0[q][i] * (q === 0 ? .8 : q === 1 ? .62 : 1) + .7, 3.2); s += v; if (q === o) m = v; } r[i] = m / s; } return r; });
  for (let z = 0; z < 2; z++) Wt = Wt.map(r => { const q = new Float32Array(N); for (let y = 0; y < gy; y++) for (let x = 0; x < gx; x++) { let s = 0, m = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= gx || Y >= gy) continue; const k = (u || v ? 1 : 2) * (S[Y * gx + X] ? 1 : .15); s += k; m += k * r[Y * gx + X]; } q[y * gx + x] = m / s; } return q; });
  const nv = (gx + 1) * (gy + 1), nb = OS.length, poids = new Float32Array(nv * nb), pos = new Float32Array(nv * 2), uv = new Float32Array(nv * 2), u = uDess(d), ox = d.pts.B[0] * d.w; for (let y = 0; y <= gy; y++) for (let x = 0; x <= gx; x++) { const i = y * (gx + 1) + x; uv[i * 2] = x / gx; uv[i * 2 + 1] = y / gy; pos[i * 2] = (x / gx * d.w - ox) * u; pos[i * 2 + 1] = (y / gy - 1) * d.h * u; for (let b = 0; b < nb; b++) { let s = 0, m = 0; for (const [X, Y] of [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]]) if (X >= 0 && Y >= 0 && X < gx && Y < gy) { s++; m += Wt[b][Y * gx + X]; } poids[i * nb + b] = m / s; } }
  const tri = []; for (let y = 0; y < gy; y++) for (let x = 0; x < gx; x++) { let p = 0; for (let v = -1; v < 2; v++) for (let w = -1; w < 2; w++) p |= S[(y + v) * gx + x + w] && x + w >= 0 && x + w < gx ? 1 : 0; if (!p) continue; const i = y * (gx + 1) + x, j = i + gx + 1; tri.push(i, i + 1, j, i + 1, j + 1, j); }
  const J = {}; for (const q in P) J[q] = [(P[q][0] / gx * d.w - ox) * u, (P[q][1] / gy - 1) * d.h * u]; R = { im, nb, nv, pos, uv, poids, tri: new Uint16Array(tri), J, out: new Float32Array(nv * 2) }; RIG.set(cle, R); if (RIG.size > 24) RIG.delete(RIG.keys().next().value); return R;
}
/* carte graphique : déforme l'image d'un seul tenant, donc sans articulation visible */
let GLC = null; const TG = 1280;
function gl3() {
  if (GLC && !GLC.g.isContextLost()) return GLC; const k = toile(TG, TG), g = k.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true }); if (!g) return null;
  const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; }, p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 p,u;uniform vec4 m;varying vec2 v;void main(){v=u;gl_Position=vec4(p*m.xy+m.zw,0.,1.);}')); g.attachShader(p, sh(g.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,v,-.8);}')); g.linkProgram(p); g.useProgram(p);
  const B = [0, 1, 2].map(() => g.createBuffer()), A = ['p', 'u'].map(n => g.getAttribLocation(p, n)); A.forEach(a => g.enableVertexAttribArray(a)); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); return GLC = { k, g, B, A, m: g.getUniformLocation(p, 'm'), tex: new Map() };
}
function texture(E, im) {
  let t = E.tex.get(im); if (t) return t; const g = E.g, n = v => 2 ** Math.ceil(Math.log2(v)), k = toile(Math.min(1024, n(im.width)), Math.min(1024, n(im.height))); k.getContext('2d').drawImage(im, 0, 0, k.width, k.height); t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, k); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); E.tex.set(im, t); if (E.tex.size > 16) { const [i, o] = E.tex.entries().next().value; g.deleteTexture(o); E.tex.delete(i); } return t;
}
function mailler(c, R) { // dessine la grille déformée (R.out) dans c
  const E = gl3(); if (!E) return false; const o = R.out; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const i of R.tri) { const x = o[i * 2], y = o[i * 2 + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } x0 -= 2; y0 -= 2; x1 += 2; y1 += 2; const w = x1 - x0, h = y1 - y0, m = c.getTransform(), s = Math.min(Math.hypot(m.a, m.b) || 1, TG / w, TG / h), pw = Math.ceil(w * s), ph = Math.ceil(h * s), g = E.g;
  g.viewport(0, TG - ph, pw, ph); g.enable(g.SCISSOR_TEST); g.scissor(0, TG - ph - 3, pw + 3, ph + 3); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.bindTexture(g.TEXTURE_2D, texture(E, R.im)); g.uniform4f(E.m, 2 / w, -2 / h, -1 - 2 * x0 / w, 1 + 2 * y0 / h);
  g.bindBuffer(g.ARRAY_BUFFER, E.B[0]); g.bufferData(g.ARRAY_BUFFER, o, g.DYNAMIC_DRAW); g.vertexAttribPointer(E.A[0], 2, g.FLOAT, false, 0, 0); g.bindBuffer(g.ARRAY_BUFFER, E.B[1]); g.bufferData(g.ARRAY_BUFFER, R.uv, g.DYNAMIC_DRAW); g.vertexAttribPointer(E.A[1], 2, g.FLOAT, false, 0, 0); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, E.B[2]); g.bufferData(g.ELEMENT_ARRAY_BUFFER, R.tri, g.DYNAMIC_DRAW); g.drawElements(g.TRIANGLES, R.tri.length, g.UNSIGNED_SHORT, 0);
  c.drawImage(E.k, 0, 0, pw, ph, x0, y0, w, h); return true;
}
const M6 = (a, p, sx = 1, sy = 1, tx = 0, ty = 0) => { const C = Math.cos(a), S = Math.sin(a), A = C * sx, B = S * sx, D = -S * sy, E = C * sy; return [A, B, D, E, p[0] - A * p[0] - D * p[1] + tx, p[1] - B * p[0] - E * p[1] + ty]; };
const X6 = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const P6 = (m, p) => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
function drawDessin(c, f, p) {
  if (p.hold && p.arms == null && !p.hands) p = Object.assign({}, p, { arms: [null, 1.25] }); const d = f.dessin, R = rig(f), t = p.t || 0, w = p.walk || 0, sw = Math.sin(p.wp || 0) * w * (p.run ? 1.4 : 1), air = !p.ride && ['vole', 'flotte'].includes(f.move), roule = f.move === 'fauteuil' && !p.ride; c.save(); c.scale(f.size || 1, f.size || 1);
  if (!p.noShadow) ombre(c, clamp(d.w * uDess(d) * .36, 34, 110), 9);
  if (!R) { c.globalAlpha *= .25; ell(c, 0, -118, 60, 110, '#8a6a4a'); c.restore(); return; }
  const J = R.J, repos = (a, b, s) => Math.atan2((b[0] - a[0]) * s, b[1] - a[1]), saut = roule ? 0 : Math.abs(sw) * -9 + (air ? -22 + Math.sin(t * 2.4) * 7 : 0), resp = Math.sin(t * 2.2) * .012, parle = p.mouth && !d.visage ? p.mouth * .05 : 0, e = p.expr;
  const T0 = M6((p.run && !roule ? .1 : 0) + (roule ? 0 : sw * .05) + Math.sin(t * 1.3) * .012, J.B, 1 - resp * .6, 1 + resp + (roule ? 0 : Math.abs(sw) * .03), 0, saut), Tt = X6(T0, M6(-.02 - sw * .05 + Math.sin(t * 1.1) * .03 + (e === 'triste' ? .09 : 0) + (p.tilt || 0), J.C, 1 - parle * .5, 1 + parle)), os = [T0, Tt];
  for (const [s, E, K, M, i] of [[-1, 'EG', 'CG', 'MG', 0], [1, 'ED', 'CD', 'MD', 1]]) { // bras : l'angle demandé, moins celui du dessin ; l'avant-bras suit en retard
    const r = repos(J[E], J[M], s); let a = r + Math.sin(t * 2 + s) * .05 - s * sw * .6, pli = Math.sin(t * 2 - .7 + s) * .05 + Math.abs(sw) * .3; if (p.arms && p.arms[i] != null) { a = p.arms[i]; pli = Math.sin(t * 5 + s) * .08; } if (p.hands) { a = repos(J[E], p.hands[i], s); pli = 0; } const A = clamp(a - r, -2.6, 2.6), m = X6(T0, M6(-A * s, J[E])); os.push(m, X6(m, M6(-pli * s, J[K])));
  }
  for (const [s, H, G2, P] of [[-1, 'HG', 'GG', 'PG'], [1, 'HD', 'GD', 'PD']]) { const a = s * sw, g = roule || p.ride ? 0 : air ? Math.sin(t * 3 + s) * .1 : -a * .55, pli = roule || p.ride ? 0 : Math.max(0, a) * .5 + (air ? .15 : 0), base = [1, 0, 0, 1, 0, air ? saut : saut * .35], m = X6(base, M6(g, J[H])); os.push(m, X6(m, M6(pli, J[G2]))); }
  const { nb, nv, pos, poids, out } = R; for (let i = 0; i < nv; i++) { let a = 0, b = 0; const x = pos[i * 2], y = pos[i * 2 + 1]; for (let q = 0; q < nb; q++) { const k = poids[i * nb + q]; if (k < .004) continue; const m = os[q]; a += k * (m[0] * x + m[2] * y + m[4]); b += k * (m[1] * x + m[3] * y + m[5]); } let s = 0; for (let q = 0; q < nb; q++) { const k = poids[i * nb + q]; if (k >= .004) s += k; } out[i * 2] = a / s; out[i * 2 + 1] = b / s; }
  if (!mailler(c, R)) { const u = uDess(d); c.drawImage(R.im, -d.pts.B[0] * d.w * u, -236 + saut, d.w * u, 236); }
  if (d.visage) { c.save(); c.translate(...P6(Tt, J.T)); c.rotate(Math.atan2(Tt[1], Tt[0])); poserVisage(c, f, p, t); c.restore(); }
  held(c, 1, p, ...P6(os[5], J.MD)); c.restore();
}
const hTete = (f, assis) => mesures(f, assis).tete;
