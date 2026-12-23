/* ===== Personnages peints : une seule forme souple par personnage, sans contour ===== */
const BASE = { style: 'rond', head: 'rond', skin: '#f7cda6', belly: '', out: 'tshirt', c1: '#e2715e', c2: '#35506e', shoes: '#7d2f3a',
  eyes: 'grands', eyeC: '#4b2e1e', mouth: 'simple', hair: 'court', hairC: '#7b3f2a', ears: 'aucune', acc: [], accC: '#f0b84a', move: 'marche', tail: 'aucune', size: 1, cils: false };
const V = (v, pitch, rate) => ({ v, pitch, rate });
const PERSOS = {
  lili: { name: '', genre: 'Fille aux couettes', cils: true, out: 'robe', c1: '#d9553f', c2: '#f0b84a', hair: 'couettes', hairC: '#b5562f', acc: ['noeud'], accC: '#2f8f87', voice: V('fille', 1.45, 1) },
  zoe: { name: '', genre: 'Fille en fauteuil', cils: true, out: 'manteau', c1: '#1f8f8a', c2: '#e8a33a', shoes: '#b43d34', hair: 'long', hairC: '#8a4a2f', acc: ['echarpe', 'fleur'], accC: '#e2583e', move: 'fauteuil', voice: V('fille', 1.35, 1) },
  tom: { name: '', genre: 'Garçon', c1: '#e8a33a', c2: '#35506e', hair: 'court', hairC: '#33242b', skin: '#b0744a', shoes: '#c8492f', voice: V('garcon', 1.25, 1) },
  nina: { name: '', genre: 'Dame à lunettes', cils: true, out: 'salopette', c1: '#f3dca6', c2: '#5b9a62', skin: '#cf9468', hair: 'boucles', hairC: '#46262b', acc: ['lunettes'], accC: '#c8492f', voice: V('femme', 1.1, 1) },
  cubix: { name: '', genre: 'Garçon en cubes', style: 'cube', c1: '#4f8f6a', c2: '#3d4468', hair: 'court', hairC: '#d9793a', voice: V('garcon', 1.1, 1.05) },
  cubette: { name: '', genre: 'Fille en cubes', cils: true, style: 'cube', c1: '#7d62ab', c2: '#d9553f', skin: '#eebb92', hair: 'long', hairC: '#2c3a55', acc: ['casque'], accC: '#efb54a', voice: V('fille', 1.3, 1.05) },
  magicien: { name: '', genre: 'Magicien', out: 'manteau', c1: '#3b3a68', c2: '#2c3a55', hair: 'court', hairC: '#c9c2bd', acc: ['chapeau', 'cape', 'barbe'], accC: '#c8492f', size: 1.15, voice: V('homme', .95, .95) },
  chat: { name: '', genre: 'Chat', skin: '#e8883a', belly: '#fbe6c4', out: 'aucun', hair: 'aucun', ears: 'chat', tail: 'longue', eyes: 'colores', mouth: 'museau', eyeC: '#dfe07a', size: .85, voice: V('souris', 1.7, 1.1) },
  chien: { name: '', genre: 'Chien', skin: '#b98a5e', belly: '#f7e6c8', out: 'aucun', hair: 'aucun', ears: 'chien', tail: 'longue', mouth: 'museau', acc: ['echarpe'], accC: '#2f8f87', size: .9, voice: V('homme', 1.2, 1.1) },
  lapin: { name: '', genre: 'Lapin', cils: true, skin: '#eadfd6', belly: '#fffaf0', out: 'aucun', hair: 'aucun', ears: 'lapin', tail: 'pompon', mouth: 'museau', acc: ['noeudpap'], accC: '#e2715e', size: .8, voice: V('souris', 1.8, 1.15) },
  ours: { name: '', genre: 'Peluche', skin: '#a9654f', belly: '#f0c8a0', out: 'aucun', hair: 'aucun', ears: 'ours', mouth: 'museau', eyes: 'boutons', eyeC: '#2c3a55', acc: ['noeudpap'], accC: '#efb54a', voice: V('homme', .8, .9) },
  robot: { name: '', genre: 'Robot', skin: '#9cc0bb', out: 'robot', c1: '#8fb3b0', c2: '#5f7f86', shoes: '#c8492f', head: 'carre', hair: 'aucun', ears: 'antenne', eyes: 'ecran', eyeC: '#fbe9b8', accC: '#efb54a', mouth: 'grille', voice: V('robot', .6, .9) },
  dragon: { name: '', genre: 'Dragon', skin: '#5b9a62', belly: '#f3dc92', out: 'aucun', hair: 'crete', hairC: '#d9553f', ears: 'cornes', tail: 'dino', eyes: 'colores', eyeC: '#f0b84a', mouth: 'croc', acc: ['ailes'], accC: '#e8a33a', move: 'vole', voice: V('monstre', .6, .9) },
  dino: { name: '', genre: 'Dino', skin: '#3f8fa0', belly: '#d9ead2', out: 'aucun', head: 'oeuf', hair: 'crete', hairC: '#e8a33a', tail: 'dino', mouth: 'dents', voice: V('monstre', .8, .95) },
  fantome: { name: '', genre: 'Fantôme', skin: '#f6efe2', out: 'drap', hair: 'aucun', move: 'flotte', eyes: 'points', voice: V('mamie', .7, .75) },
  monstre: { name: '', genre: 'Monstre', skin: '#7d62ab', belly: '#c9b3dc', out: 'aucun', head: 'large', hair: 'boucles', hairC: '#54407f', ears: 'cornes', eyes: 'cyclope', eyeC: '#e8a33a', mouth: 'dents', voice: V('monstre', .35, .8) },
  alien: { name: '', genre: 'Extraterrestre', skin: '#a3c768', out: 'tshirt', c1: '#d8cfe0', c2: '#8d7fb0', head: 'oeuf', hair: 'aucun', ears: 'antennes', eyes: 'noirs', size: .9, voice: V('robot', 1.8, 1.2) },
};
for (const k in PERSOS) PERSOS[k] = Object.assign({}, BASE, PERSOS[k]);

const EXPR = { content: 'Content', rire: 'Rigole', triste: 'Triste', surpris: 'Surpris', fache: 'Fâché', peur: 'Peur', amoureux: 'Adore', dort: 'Dort' };
const ACTS = { sauter: ['Sauter', 1.8], danser: ['Danser', 3.2], saluer: ['Saluer', 2.2], tourner: ['Tourner', 1.8], tomber: ['Tomber', 1], trembler: ['Trembler', 1.8], relever: ['Se relever', .8] };

const NUIT = '#2b2036', CREME = '#fff3d8', PRUNE = '#7d2136', CORAIL = '#ee7d73';
function headDim(f) {
  if (f.style === 'cube') return { rx: 47, ry: 45, sq: 6 };
  return { rond: { rx: 54, ry: 49 }, oeuf: { rx: 48, ry: 59 }, carre: { rx: 54, ry: 45, sq: 16 }, large: { rx: 66, ry: 46 } }[f.head] || { rx: 54, ry: 49 };
}
const HY = -176; // centre de la tête
/* la tête : un galet peint, un peu de travers pour ne pas être un rond parfait */
const TETE = [[-1, -.05], [-.86, -.66], [-.24, -.98], [.54, -.9], [1, -.22], [.95, .46], [.46, .91], [-.2, .97], [-.84, .57]];
const tetePts = d => d.sq ? [[-.96, -.84], [0, -1.02], [.93, -.88], [1.02, 0], [.93, .88], [0, 1.02], [-.95, .85], [-1.02, 0]].map(([x, y]) => [x * d.rx, HY + y * d.ry]) : TETE.map(([x, y]) => [x * d.rx, HY + y * d.ry]);
const auTour = (c, a, d) => [Math.cos(a) * d.rx, HY + Math.sin(a) * d.ry];

/* p : pose {t, walk, wp, mouth, blink, expr, arms, hands, noShadow} */
function drawPerso(c, f, p) {
  if (f.dessin) return drawDessin(c, f, p);
  if (p.hold && p.arms == null && !p.hands) p = Object.assign({}, p, { arms: [.32, 1.25] });
  c.save(); const sz = f.size || 1; c.scale(sz, sz); c.lineJoin = 'round';
  const cube = f.style === 'cube', d = headDim(f), t = p.t || 0, w = p.walk || 0, sw = Math.sin(p.wp || 0) * w * (p.run ? 1.45 : 1);
  const has = a => (f.acc || []).includes(a), drap = f.out === 'drap', bete = f.out === 'aucun';
  const roule = f.move === 'fauteuil' && !p.ride, air = !p.ride && (f.move === 'flotte' || f.move === 'vole');
  let lift = roule ? 0 : Math.abs(sw) * -6; if (air) lift = -20 + Math.sin(t * 2.4) * 7;
  if (!p.noShadow) ombre(c, roule ? 80 : 58, 9);
  c.translate(0, lift); if (p.run && !roule) c.rotate(.12);
  const s = Math.sin(t * 2.2) * .011 + (roule || cube ? 0 : (Math.abs(sw) - .5 * w) * -.035); c.scale(1 + s, 1 - s); // le corps respire et s'étire
  const pantC = bete ? f.skin : f.c2, topC = bete ? f.skin : f.c1, shoe = bete ? shade(f.skin, -.2) : f.shoes, traine = Math.sin(t * 2) * 2.5 - w * 9; // cheveux et tissus en retard sur le mouvement
  const o = { cube, d, t, w, sw, roule, air, bete, topC, pantC, shoe, traine, has };
  if (has('ailes')) ailes(c, f, o);
  if (has('cape')) { tache(c, [[-20, -132], [18, -132], [34, -90], [44 + traine, -14], [10 + traine, -8], [-28 + traine, -5], [-58 + traine * 1.4, -16], [-38, -84]], f.accC, 1.4); for (const x of [-22, 6]) effile(c, [[x * .5, -100], [x + traine * .4, -56], [x * 1.4 + traine, -18]], 1.8, shade(f.accC, -.28)); }
  if (!roule) queue(c, f, o);
  hairBack(c, f, o);
  if (drap) drapBody(c, f, o);
  else {
    if (roule) fauteuilDos(c); jambes(c, f, p, o); arm(c, f, -1, p, o); corps(c, f, o); if (roule) fauteuilDevant(c, (p.wp || 0) * .8);
  }
  c.save(); c.translate(0, -130 + Math.sin(t * 2.2 - .5) * 1.2); c.rotate((p.tilt ?? -.035) + sw * .035 + Math.sin(t * 1.1) * .012); c.translate(0, 130);
  ears(c, f, o, true); if (!drap) tetePeau(c, f, o); ears(c, f, o, false);
  face(c, f, p, d, t); hairFront(c, f, o); hats(c, f, o); c.restore();
  if (!drap) cou(c, f, o);
  if (drap) held(c, 1, p, 62, -110); else arm(c, f, 1, p, o);
  c.restore();
}
function ailes(c, f, o) { for (const s of [-1, 1]) { c.save(); c.translate(s * 16, -108); c.scale(s, 1); c.rotate(Math.sin(o.t * (o.air ? 9 : 3)) * (o.air ? .35 : .08) - .1); tache(c, [[-4, 6], [22, -40], [66, -66], [106, -56], [92, -28], [96, -2], [66, -6], [52, 14], [26, 8]], f.accC, -.5); for (const [x, y] of [[92, -48], [86, -10], [50, 6]]) effile(c, [[6, -4], [x * .5, y * .8 - 10], [x, y]], 2, shade(f.accC, -.3)); c.restore(); } }
function queue(c, f, o) {
  const g = Math.sin(o.t * 3) * 7, k = f.skin;
  if (f.tail === 'longue') { tube(c, [[-14, -54, 8], [-48, -46, 8.5], [-66, -74, 8], [-54 + g, -108 + g * .4, 5]], k); tube(c, [[-61 + g * .7, -94, 7], [-54 + g, -110 + g * .4, 4.6]], f.ears === 'chat' ? shade(k, -.34) : f.belly || shade(k, .5)); }
  if (f.tail === 'pompon') ell(c, -36, -62, 15, 14, f.belly || shade(k, .5));
  if (f.tail === 'dino') { tube(c, [[-8, -66, 24], [-44, -42, 17], [-76, -24 + g * .4, 9], [-106, -34 + g, 2]], k); for (const [x, y] of [[-38, -62], [-60, -44], [-80, -33 + g * .5]]) plat(c, [[x - 8, y + 5], [x - 5, y - 11], [x + 8, y + 1]], f.hairC); }
}
function jambes(c, f, p, o) {
  const { cube, sw, t, air, roule, pantC, shoe, bete, w } = o, rayee = f.out === 'robe' || f.out === 'manteau';
  const rayures = l => { if (rayee) for (const [x, y, dx, dy] of l) trait(c, [[x - dx, y - dy, 1.6], [x + dx, y + dy, 1.6]], CREME); };
  if (roule) { tube(c, [[8, -56, 11], [40, -52, 10], [50, -30, 8.5], [53, -14, 7.5]], pantC); rayures([[33, -53, .6, 9.5], [45.5, -42, 8.6, 3], [50.5, -29, 8.6, 1.4], [52.5, -18, 7.8, .8]]); return pied(c, 56, -10, shoe, bete); }
  if (p.ped) { for (const s of [-1, 1]) { const q = p.ped(s); tube(c, [[s * 5, -60, 11], [(s * 5 + q[0]) / 2 + 15, (-60 + q[1]) / 2 - 7, 10], [q[0], q[1], 7.5]], s < 0 ? shade(pantC, -.14) : pantC); pied(c, q[0] + 4, q[1] + 2, shoe, bete); } return; }
  if (p.noLegs) return;
  for (const s of [-1, 1]) {
    const a = s * sw, dg = air ? Math.sin(t * 3 + s) * 4 : 0, fx = s * 15 + a * 21 + dg, fy = -8 - Math.max(0, a) * 12, k = s < 0 && w ? shade(pantC, -.12) : pantC;
    if (cube) { c.save(); c.translate(s * 16, -62); c.rotate(-a * .5 + dg * .02); rr(c, -14, 0, 28, 50, 2, k); box(c, 8, 2, 6, 42, shade(k, -.2)); rr(c, -16, 44, 33, 18, 2, shoe); c.restore(); continue; }
    const kx = (s * 13 + fx) / 2 + Math.max(0, a) * 12 + 1.5, ky = -33 - Math.max(0, a) * 5; tube(c, [[s * 12, -62, bete ? 14 : 11], [kx, ky, bete ? 11.5 : 9.5], [fx, fy - 3, 8]], k); rayures([[(s * 12 + kx) / 2, -44, 9, a], [kx * .8 + fx * .2, -31, 8.6, a], [(kx + fx) / 2, (ky + fy) / 2 + 2, 8, a]]); pied(c, fx + 4, fy, shoe, bete);
  }
}
const pied = (c, x, y, col, patte) => { tache(c, patte ? [[x - 15, y + 7], [x - 13, y - 7], [x + 2, y - 9], [x + 15, y - 3], [x + 16, y + 7]] : [[x - 14, y + 8], [x - 14, y - 7], [x - 1, y - 9], [x + 18, y - 1], [x + 22, y + 7]], col); if (patte) for (const q of [5, 10]) effile(c, [[x + q, y - 3], [x + q + 1, y + 1], [x + q, y + 5]], 1, shade(col, -.35)); };
function corps(c, f, o) {
  const { cube, roule, topC, t } = o, dk = shade(topC, -.32), b = roule ? -48 : -40;
  if (cube) { bloc(c, -33, -130, 62, 72, 8, topC); if (f.belly && o.bete) { rr(c, -20, -114, 38, 46, 3, f.belly); return; } if (!o.bete) { box(c, -31, -67, 58, 6, dk); rr(c, -18, -110, 32, 30, 3, shade(topC, .55)); heart(c, -2, -96, 9, '#d9553f'); } return; }
  if (f.out === 'robe') { tache(c, [[-18, -132], [16, -133], [26, -104], [44, -66], [50, b - 2], [24, b + 4], [0, b + 1], [-24, b + 4], [-50, b - 2], [-42, -66], [-27, -104]], topC, 1.4); for (const [x, y] of [[-24, -62], [2, -70], [27, -60], [-12, -88], [15, -92], [-37, -50], [12, -49]]) dot(c, x, y, 2.8, CREME); return; }
  if (f.out === 'manteau') { tache(c, [[-18, -131], [17, -132], [29, -98], [43, b - 14], [38, b - 1], [0, b + 1], [-43, b - 3], [-42, b - 16], [-29, -98]], topC, 1.35); for (const y of [-113, -96, -79]) dot(c, 3 + (y + 113) * .05, y, 2.7, CREME); effile(c, [[-34, b - 8], [-8, b - 12], [12, b - 9], [37, b - 9]], 1.8, dk); return; }
  if (f.out === 'robot') { tache(c, [[-34, -128], [-4, -132], [32, -129], [39, -94], [34, -56], [0, -51], [-35, -55], [-39, -94]], topC, 1.4); tache(c, [[-19, -115], [18, -117], [21, -83], [-18, -80]], '#f7e3b5', .1); const k = 1 + Math.sin(t * 5) * .06; heart(c, 1, -99, 11 * k, '#e2583e'); for (const [x, y] of [[-29, -65], [28, -66], [-28, -120], [27, -121]]) dot(c, x, y, 2.4, '#4a6670'); return; }
  tache(c, o.bete ? [[-22, -132], [20, -132], [35, -96], [40, -64], [30, -45], [0, -41], [-31, -45], [-40, -64], [-35, -96]] : [[-19, -132], [17, -132], [30, -100], [35, -70], [32, -52], [0, -48], [-33, -52], [-36, -70], [-30, -100]], topC, 1.4);
  if (o.bete) { if (f.belly) tache(c, [[-12, -120], [14, -120], [22, -88], [16, -60], [1, -54], [-15, -60], [-20, -88]], f.belly, 1.5); if (f.ears === 'chat') for (const y of [-88, -73, -59]) for (const s of [-1, 1]) trait(c, [[s * (37 + (y + 88) * .06), y, 2.8], [s * 25, y + 3, .4]], shade(f.skin, -.34)); if (f.tail === 'dino') for (const y of [-104, -90, -76]) effile(c, [[-12, y], [1, y + 3], [14, y]], 1.4, shade(f.belly || f.skin, -.22)); }
  if (f.out === 'tshirt') for (const y of [-112, -93, -74]) { const x = 22 + (y + 132) * .2; trait(c, [[-x, y, 1.6], [0, y + 3, 3], [x, y, 1.6]], shade(topC, .62)); }
  if (f.out === 'salopette') { for (const s of [-1, 1]) trait(c, [[s * 15, -128, 3.6], [s * 13, -100, 4]], f.c2); tache(c, [[-18, -106], [18, -107], [22, -86], [36, -72], [32, -48], [0, -44], [-33, -48], [-37, -72], [-22, -86]], f.c2, 1.3); tache(c, [[-11, -96], [11, -97], [9, -80], [-9, -79]], shade(f.c2, .25), .1); for (const s of [-1, 1]) dot(c, s * 13, -101, 3, '#efb54a'); }
}
function cou(c, f, o) { // ce qui se porte autour du cou passe devant la tête et le corps
  const a = f.accC, l = o.traine;
  if (o.has('echarpe') || o.has('foulard')) { tache(c, [[-26, -136], [0, -131], [26, -137], [30, -126], [0, -117], [-29, -124]], a, .1); tube(c, [[-15, -125, 6], [-22 + l * .5, -106, 7], [-20 + l * 1.3, -90, 6.5]], a); for (const y of [-103, -96]) trait(c, [[-28 + l, y, .9], [-15 + l, y + 1, .9]], CREME); }
  if (o.has('noeudpap')) { tache(c, [[0, -125], [-19, -135], [-22, -122], [-17, -114]], a); tache(c, [[0, -125], [19, -135], [22, -122], [17, -114]], a); ell(c, 0, -125, 5, 5.5, shade(a, -.25)); }
}
function tetePeau(c, f, o) {
  const { cube, d, bete } = o, hum = f.ears === 'aucune' && !bete, k = f.skin;
  if (cube) { bloc(c, -d.rx, HY - d.ry, 2 * d.rx - 7, 2 * d.ry, 10, k, 3); return; }
  if (hum && !['long', 'boucles'].includes(f.hair)) for (const s of [-1, 1]) { ell(c, s * (d.rx - 1), HY + 6, 8, 11, k); plat(c, [[s * (d.rx + 1) - 3, HY + 6], [s * (d.rx + 1), HY], [s * (d.rx + 1) + 3, HY + 6], [s * (d.rx + 1), HY + 11]], shade(k, -.2)); }
  tache(c, tetePts(d), k, .25, bete ? 1 : .55);
  if (bete && f.ears === 'chat') for (const x of [-10, 0, 10]) trait(c, [[x, HY - d.ry + 1, 2.8], [x * .8, HY - d.ry + 16, .4]], shade(k, -.34));
  if (bete && f.ears === 'chien') tache(c, [[12, HY - 28], [34, HY - 32], [45, HY - 8], [30, HY + 12], [11, HY + 2]], shade(k, -.25), 1);
  if (f.tail === 'dino') for (const [x, y, r] of [[-34, -26, 5], [-24, -34, 3.4], [36, -26, 4.4], [27, -35, 3]]) ell(c, x * d.rx / 54, HY + y * d.ry / 49, r, r * .9, shade(k, -.2));
}
/* les bras partent du corps d'un seul geste, le coude suit avec un peu de retard */
function arm(c, f, s, p, o) {
  const { cube, roule, t, sw, w, topC } = o; let a = .3 + Math.sin(t * 2 + s) * .04 - s * sw * .85, L = 51; if (p.arms != null) a = p.arms[s < 0 ? 0 : 1];
  const sx = s * (f.out === 'robot' ? 29 : 20), sy = -118; let hx = sx + s * 12 + Math.sin(a) * L * s, hy = sy + 2 + Math.cos(a) * L;
  if (roule && p.arms == null) { if (s > 0) { hx = 46; hy = -84; } else { hx = -26; hy = -68; } } if (p.hands) [hx, hy] = p.hands[s < 0 ? 0 : 1];
  const k = f.out === 'robot' ? f.c2 : topC, col = s > 0 ? shade(k, .06) : shade(k, -.13);
  if (cube) {
    c.save(); c.translate(s * 34, sy - 5); const an = p.hands ? Math.atan2(hx - s * 34, hy - sy + 5) * s : roule && s > 0 && p.arms == null ? 1 : a; c.rotate(-an * s);
    rr(c, s < 0 ? -20 : -2, -4, 22, 50, 2, col); rr(c, s < 0 ? -20 : -2, 42, 22, 19, 2, f.skin); c.restore(); held(c, s, p, s * 34 + Math.sin(an) * 54 * s + 6, sy - 5 + Math.cos(an) * 54); return;
  }
  const dx = hx - sx, dy = hy - sy, n = Math.hypot(dx, dy) || 1, pli = clamp((66 - n) * .5, 5, 20), ex = (sx + hx) / 2 + Math.abs(dy) / n * pli * s, ey = (sy + hy) / 2 + Math.abs(dx) / n * pli * .9;
  const m = f.out === 'robot' ? f.accC : f.skin, an = Math.atan2(hy - ey, hx - ex), ux = Math.cos(an), uy = Math.sin(an);
  const main = () => { ell(c, hx + ux * 5, hy + uy * 5, 8, 7.4, m, 0, an); if (f.out !== 'robot') tube(c, [[hx + ux * 3, hy + uy * 3, 3], [hx + ux * 7 + uy * 9 * s, hy + uy * 7 - ux * 9 * s, 2.4]], m); };
  if (s < 0) main(); tube(c, [[sx, sy, 8], [ex, ey, 9], [hx, hy, 7]], col); held(c, s, p, hx + ux * 5, hy + uy * 5); if (s > 0) main();
}
function held(c, s, p, x, y) { const o = s > 0 && p.hold && OBJETS[p.hold]; if (!o) return; c.save(); c.translate(x, y + (o.grip || 8)); const k = o.hk || .55; c.scale(k, k); o.d(c, { t: p.t || 0, wp: 0 }); c.restore(); }
/* ---------- Fauteuil électrique ---------- */
function fauteuilDos(c) { tache(c, [[-56, -112], [-46, -117], [-37, -110], [-36, -52], [32, -48], [36, -33], [-38, -30], [-53, -42]], '#35506e', 1.3); trait(c, [[-50, -104, 3.4], [-66, -108, 3.8]], '#2b2f4d'); }
function fauteuilDevant(c, roll) {
  trait(c, [[30, -38, 4], [48, -20, 4], [54, -3, 3.6], [80, -2, 3.4]], '#35506e'); tache(c, [[-30, -44], [26, -44], [28, -24], [-28, -22]], '#7d62ab', .1);
  trait(c, [[-36, -72, 3.6], [0, -73, 4], [40, -72, 3.6]], '#2b2f4d'); trait(c, [[45, -72, 2.6], [46, -84, 2]], '#2b2f4d'); dot(c, 46, -86, 4.6, '#e2583e');
  for (const [x, r] of [[-15, 27], [42, 14]]) { ell(c, x, -r, r, r, '#2b2f4d'); ell(c, x, -r, r * .7, r * .7, '#efb54a'); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + roll * 18 / r; trait(c, [[x, -r, .9], [x + Math.cos(a) * r * .66, -r + Math.sin(a) * r * .66, 1.1]], '#8c4a26'); } dot(c, x, -r, r * .17, '#b43d34'); }
}
function drapBody(c, f, o) {
  const { t } = o, l = o.traine, q = [[-54, HY + 4], [-46, HY - 38], [-8, HY - 56], [38, HY - 46], [55, HY], [58, -96], [66 + l * .4, -34]]; for (let i = 0; i < 4; i++) q.push([50 - i * 32 + l, -12 + Math.sin(t * 4 + i) * 5 - (i % 2) * 4], [34 - i * 32 + l, -30 + Math.sin(t * 4 + i) * 4]); q.pop(); q.push([-64 + l * .4, -34], [-57, -96]);
  tache(c, q, f.skin, 1.4); for (const x of [-26, 2, 30]) effile(c, [[x, -98], [x + 3 + l * .3, -66], [x * 1.2 + l * .7, -38]], 2, shade(f.skin, -.16));
  for (const s of [-1, 1]) tube(c, [[s * 46, -122, 10], [s * 62, -112 + Math.sin(t * 3 + s) * 4, 9], [s * 74, -120 + Math.sin(t * 3 + s) * 7, 5]], f.skin);
}
function ears(c, f, o, back) {
  const { d, t } = o, tw = Math.sin(t * 1.7) * .05, top = HY - d.ry, k = f.skin, inn = '#e58b80';
  if (back) for (const s of [-1, 1]) {
    c.save(); c.scale(s, 1);
    if (f.ears === 'chat') { tache(c, [[d.rx * .3, top + 10], [d.rx * .78, top - 24], [d.rx * .95, top - 20], [d.rx * .93, HY - 10], [d.rx * .5, HY - 14]], k, 1.2); plat(c, [[d.rx * .5, top + 8], [d.rx * .82, top - 13], [d.rx * .84, top + 16]], inn); }
    if (f.ears === 'lapin') { c.translate(20, top + 10); c.rotate(.16 + tw * 2 + (s > 0 ? .1 : 0)); tache(c, [[-11, 0], [-14, -40], [-2, -86], [10, -74], [15, -36], [11, 2]], k, 1.4); plat(c, [[-5, -10], [-6, -40], [1, -70], [7, -38], [5, -8]], inn); }
    if (f.ears === 'ours') { ell(c, 39, top + 9, 18, 18, k); ell(c, 40, top + 9, 10, 10, f.belly || inn); }
    if (f.ears === 'cornes') { tache(c, [[14, top + 10], [24, top - 14], [48, top - 32], [47, top - 8], [36, top + 18]], '#f3e2b8', -1); for (const y of [-2, -12]) effile(c, [[21 - y * .3, top + y], [31 - y * .2, top + y + 5], [40, top + y + 6]], 1.2, '#c09a5a'); }
    if (f.ears === 'antennes') { trait(c, [[16, top + 6, 3], [18, top - 16, 2.6], [32 + tw * 60, top - 32, 2]], shade(k, -.35)); ell(c, 33 + tw * 60, top - 35, 7.5, 7.5, '#e2583e'); }
    c.restore();
  }
  if (back && f.ears === 'antenne') { const g = tw * 40; trait(c, [[0, top + 4, 2.4], [5 + g * .5, top - 13, 2.4], [-2 + g, top - 24, 1.8]], '#4a6670'); ell(c, -2 + g, top - 30, 8, 8, '#e2583e'); for (const s of [-1, 1]) ell(c, s * (d.rx + 1), HY + 1, 9, 13, f.accC); }
  if (!back && f.ears === 'chien') for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.translate(d.rx - 8, HY - d.ry + 16); c.rotate(-.18 + tw + o.w * .12 * s); tache(c, [[-9, -4], [6, -8], [19, 16], [20, 46], [8, 56], [-3, 42], [-4, 16]], shade(k, -.36), 1.4); c.restore(); }
}
function hairBack(c, f, o) {
  const { cube, d, traine: l } = o, h = f.hairC, X = x => x * d.rx / 54, Y = y => HY + y * d.ry / 49, dk = shade(h, -.12);
  if (f.hair === 'long') { if (cube) rr(c, -d.rx - 6, HY - d.ry - 2, d.rx * 2 + 12, 122, 2, h); else { tache(c, [[X(-58), Y(-8)], [X(-34), Y(-56)], [X(20), Y(-60)], [X(58), Y(-20)], [X(64) + l * .3, Y(36)], [X(74) + l, Y(92)], [X(44) + l, Y(86)], [X(14) + l, Y(92)], [X(-22) + l, Y(86)], [X(-64) + l, Y(98)], [X(-60) + l * .3, Y(44)]], dk, 1.4); for (const x of [-52, -42, 50, 60]) effile(c, [[X(x), Y(20)], [X(x * 1.02) + l * .4, Y(52)], [X(x * 1.05) + l, Y(84)]], 1.6, shade(h, .3)); } }
  if (f.hair === 'couettes') for (const s of [-1, 1]) { if (cube) rr(c, s * (d.rx + 13) - 13, HY - 10, 26, 62, 2, h); else { const x = s * (d.rx + 4), y = HY - 8; tache(c, [[x - s * 6, y - 8], [x + s * 14, y - 12], [x + s * 32 + l * .6, y + 14], [x + s * 30 + l, y + 52], [x + s * 18 + l * 1.3, y + 66], [x + s * 8 + l * .7, y + 40], [x - s * 4, y + 14]], h, 1.2); effile(c, [[x + s * 10, y - 2], [x + s * 23 + l * .6, y + 20], [x + s * 21 + l, y + 50]], 1.8, shade(h, .35)); } }
  if (f.hair === 'chignon') { cube ? rr(c, -18, HY - d.ry - 30, 36, 32, 2, h) : tache(c, [[-20, Y(-54)], [-22, Y(-74)], [2, Y(-86)], [25, Y(-72)], [20, Y(-52)]], h, .8); if (!cube) effile(c, [[-13, Y(-66)], [1, Y(-76)], [16, Y(-68)]], 1.8, shade(h, .35)); }
  if (f.hair === 'boucles') for (let i = 0; i < 13; i++) { const a = Math.PI * (.8 + i * .117), r = 17 + BRUIT[i * 9] * 8; ell(c, Math.cos(a) * (d.rx + 6), HY - 2 + Math.sin(a) * (d.ry + 7) + (i % 2) * 3, r, r, i % 3 ? h : dk); }
  if (f.hair === 'crete') for (let i = 0; i < 5; i++) { const a = -Math.PI * (.24 + i * .13), [x, y] = auTour(c, a, d), z = 24 - Math.abs(i - 2) * 4; c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2 - .2); tache(c, [[-12, 6], [-7, -z * .6], [-1, -z], [9, -z * .4], [12, 6]], h, 1.3); c.restore(); }
}
function hairFront(c, f, o) {
  const { cube, d } = o, h = f.hairC, X = x => x * d.rx / 54, Y = y => HY + y * d.ry / 49, clair = shade(h, .34); if (['aucun', 'crete'].includes(f.hair)) return;
  if (cube) { bloc(c, -d.rx - 3, HY - d.ry - 5, d.rx * 2 - 1, 24, 11, h); rr(c, -d.rx - 3, HY - d.ry + 8, 18, f.hair === 'court' ? 26 : 40, 2, h); if (f.hair !== 'court') rr(c, d.rx - 18, HY - d.ry + 8, 15, 40, 2, h); for (const x of [-34, -18, 6]) box(c, x, HY - d.ry, 11, 4, clair); return; }
  const P = l => l.map(([x, y]) => [X(x), Y(y)]);
  if (f.hair === 'court') { tache(c, P([[-59, 4], [-62, -24], [-46, -52], [-26, -58], [-14, -70], [4, -60], [22, -68], [32, -56], [50, -46], [61, -20], [58, 6], [48, -8], [38, -26], [22, -20], [6, -30], [-14, -18], [-30, -26], [-46, -8]]), h, -.4); for (const l of [[[-48, -20], [-32, -42], [-10, -50]], [[-4, -34], [14, -50], [36, -46]], [[52, -14], [48, -32], [38, -42]]]) effile(c, P(l), 1.9, clair); return; }
  if (f.hair === 'boucles') { tache(c, P([[-60, 0], [-58, -36], [-28, -60], [14, -64], [48, -46], [62, -8], [48, -14], [40, -30], [0, -34], [-40, -26]]), h, .3); for (const [x, y, r] of [[-46, -18, 14], [-26, -34, 15], [0, -40, 15], [26, -36, 15], [46, -20, 14]]) ell(c, X(x), Y(y), r, r, h); for (const [x, y] of [[-44, -22], [-22, -42], [6, -50], [32, -42], [-2, -34], [50, -20]]) effile(c, [[X(x) - 6, Y(y) + 3], [X(x) - 1, Y(y) - 5], [X(x) + 6, Y(y) - 1], [X(x) + 3, Y(y) + 4]], 1.5, clair); return; }
  if (f.hair === 'long') tache(c, P([[-59, 14], [-61, -25], [-32, -59], [11, -64], [50, -46], [62, -11], [59, 17], [48, -3], [36, -21], [19, -29], [-6, -27], [-28, -18], [-45, -2]]), h, -.4);
  else tache(c, P([[-59, 6], [-61, -25], [-34, -58], [0, -60], [34, -58], [60, -24], [59, 6], [48, -10], [32, -24], [4, -36], [-6, -30], [-26, -14], [-46, -4]]), h, -.4);
  for (const l of [[[-51, -11], [-33, -39], [0, -53], [27, -51]], [[-41, -14], [-17, -36], [16, -43]], [[53, -8], [46, -31], [30, -46]]]) effile(c, P(l), 1.9, clair);
  if (f.hair === 'couettes') for (const s of [-1, 1]) { const x = s * (d.rx + 3), y = HY - 12; tache(c, [[x - 7, y - 6], [x + 6, y - 8], [x + 8, y + 7], [x - 6, y + 8]], f.accC); }
}
function hats(c, f, o) {
  const { d, has, cube } = o, top = HY - d.ry, a = f.accC;
  if (has('barbe')) { const b = f.hairC; tache(c, [[-44, HY + 16], [-26, HY + 24], [4, HY + 17], [32, HY + 24], [50, HY + 14], [42, HY + 48], [20, HY + 72], [4, HY + 90], [-14, HY + 70], [-36, HY + 48]], b, 1.4); for (const x of [-22, 4, 28]) effile(c, [[x, HY + 40], [x * .8 + 2, HY + 56], [x * .5 + 4, HY + 70]], 1.6, shade(b, -.2)); bouche(c, f, o.p || {}, d, HY + 31); }
  if (has('lunettes')) { for (const s of [-1, 1]) { const x = s * 21 + 4; c.beginPath(); c.ellipse(x, HY - 1, 16, 15, 0, 0, TAU); c.fillStyle = 'rgba(255,248,225,.2)'; c.fill(); const q = []; for (let i = 0; i <= 12; i++) q.push([x + Math.cos(i * TAU / 12) * 16, HY - 1 + Math.sin(i * TAU / 12) * 15, 2 + BRUIT[i * 5] * .7]); trait(c, q, a); } trait(c, [[-1, HY - 3, 1.8], [4, HY - 5, 1.8], [9, HY - 3, 1.8]], a); }
  if (has('casque')) { const q = []; for (let i = 0; i <= 8; i++) { const g = Math.PI * (1.04 + i * .115); q.push([Math.cos(g) * (d.rx + 8), HY - 2 + Math.sin(g) * (d.ry + 14), 4]); } trait(c, q, shade(a, -.3)); for (const s of [-1, 1]) tache(c, [[s * (d.rx + 6) - 9, HY - 14], [s * (d.rx + 6) + 8, HY - 16], [s * (d.rx + 6) + 10, HY + 16], [s * (d.rx + 6) - 9, HY + 18]], a, 1.4); }
  if (has('noeud')) { const x = 24, y = top + 1; tache(c, [[x, y], [x - 21, y - 16], [x - 27, y - 2], [x - 20, y + 10]], a); tache(c, [[x, y], [x + 19, y - 17], [x + 27, y - 4], [x + 21, y + 9]], a); ell(c, x, y - 2, 6, 6.5, shade(a, -.25)); }
  if (has('casquette')) { tache(c, [[-d.rx - 4, top + 26], [-d.rx + 2, top + 2], [-14, top - 15], [26, top - 12], [d.rx + 1, top + 8], [d.rx + 4, top + 25], [0, top + 20]], a, .3); tache(c, [[6, top + 19], [40, top + 13], [d.rx + 34, top + 22], [d.rx + 28, top + 31], [30, top + 28]], shade(a, -.25), .1); dot(c, 4, top - 13, 4, CREME); }
  if (has('chapeau')) { tache(c, [[-34, top + 8], [-26, top - 30], [-12, top - 62], [10, top - 86], [30, top - 78], [18, top - 56], [26, top - 26], [38, top + 6]], '#3b3a68', 1.3); tache(c, [[-66, top + 14], [-30, top + 1], [32, top], [68, top + 12], [30, top + 20], [-32, top + 21]], '#3b3a68', .05); trait(c, [[-31, top - 4, 4.5], [0, top + 1, 5], [33, top - 5, 4.5]], a); star(c, -2, top - 32, 9, '#f0c75e', 0, .2); star(c, 12, top - 56, 5.5, '#f0c75e', 0, .5); }
  if (has('couronne')) { poly(c, [[-33, top + 12], [-38, top - 22], [-18, top - 6], [1, top - 32], [19, top - 7], [39, top - 24], [35, top + 11], [0, top + 15]], '#efb54a'); for (const [x, y, r, k] of [[0, 0, 5, '#d9553f'], [-20, 3, 3.6, '#2f8f87'], [21, 2, 3.6, '#2f8f87'], [1, -33, 3.6, '#d9553f'], [-38, -22, 3, CREME], [39, -24, 3, CREME]]) dot(c, x, top + y, r, k); }
  if (has('fleur')) { const x = cube ? 26 : 40, y = top + 8; for (let i = 0; i < 5; i++) ell(c, x + Math.cos(i * TAU / 5) * 7.4, y + Math.sin(i * TAU / 5) * 7.4, 5.6, 5.6, '#f6d25a'); ell(c, x, y, 4, 4, a); }
}
/* ---------- Le visage ---------- */
function face(c, f, p, d, t) {
  const e = p.expr || 'content', scr = f.eyes === 'ecran', x0 = 4, hum = f.out !== 'aucun' && f.out !== 'drap' && f.ears === 'aucune' && !scr;
  const R = d.regl, dec = s => !R ? [0, 0] : cyc ? [(R.G[0] + R.D[0]) / 2, (R.G[1] + R.D[1]) / 2] : s < 0 ? R.G : R.D; // regl : yeux et bouche déplacés sur un dessin
  c.save(); if (scr) tache(c, [[-39, HY - 25], [0, HY - 30], [40, HY - 26], [43, HY + 2], [37, HY + 27], [0, HY + 30], [-38, HY + 26], [-42, HY]], '#2c3a55', .3);
  const L = scr ? f.eyeC : NUIT, y = HY + (scr ? -4 : 1), ferme = p.blink || e === 'dort', cyc = f.eyes === 'cyclope', xs = cyc ? [x0] : [x0 - 21, x0 + 21], G2 = cyc ? 1.7 : 1, large = e === 'surpris' || e === 'peur' ? 1.25 : 1, coul = f.eyes === 'colores' || cyc || scr;
  /* joues */
  if (scr) for (const s of [-1, 1]) ell(c, x0 - 2 + s * 32, HY + 11, 5, 3.4, '#c9574a'); else for (const s of [-1, 1]) { const j = dec(s), x = x0 + s * (d.rx * .63) + j[0], Y = HY + 15 + (R ? (j[1] + R.B[1]) / 2 : 0), g = c.createRadialGradient(x, Y, 0, x, Y, 11); g.addColorStop(0, 'rgba(232,96,80,.62)'); g.addColorStop(.55, 'rgba(232,96,80,.36)'); g.addColorStop(1, 'rgba(232,96,80,0)'); c.fillStyle = g; c.fillRect(x - 12, Y - 12, 24, 24); }
  for (const x of xs) {
    const s = x < x0 ? -1 : 1; c.save(); if (R) { const j = dec(s); c.translate(x + j[0], y + j[1]); c.scale(R.ty, R.ty); c.translate(-x, -y); }
    const cils = Y => { if (f.cils) for (const [a, b, q] of [[6, -5, -5], [7.5, -1, -2.5]]) trait(c, [[x + s * (a - 2), Y + b, 1.3], [x + s * (a + 5), Y + b + q, .3]], NUIT); };
    if (e === 'amoureux') heart(c, x, y, 10.5 * G2, scr ? '#ee7d73' : '#d9443f');
    else if (e === 'rire') trait(c, [[x - 9 * G2, y + 4, .7], [x, y - 5 * G2, 2.4], [x + 9 * G2, y + 4, .7]], L);
    else if (ferme) { trait(c, [[x - 8 * G2, y, .7], [x, y + 4.5, 2.1], [x + 8 * G2, y, .7]], L); cils(y + 5); }
    else if (coul) { const rx = (scr ? 9.4 : 8.4) * G2 * large, ry = (scr ? 9.4 : 10) * G2 * large, q = e === 'peur' ? .6 : 1; ell(c, x, y, rx, ry, f.eyeC); if (cyc) ell(c, x, y, rx * .66, ry * .66, shade(f.eyeC, -.3)); ell(c, x + 1, y, rx * .46 * q, ry * .76 * q, NUIT); dot(c, x + 2.6, y - ry * .32, rx * .2, '#fff8e8'); cils(y - 4); }
    else if (f.eyes === 'noirs') { ell(c, x, y - 1, 9.5 * large, 14.5 * large, '#352b45', 0, s * .34); dot(c, x + 2.5, y - 7, 3, '#fff8e8'); dot(c, x - 2, y + 6, 1.5, '#b9a9c9'); }
    else if (f.eyes === 'boutons') { ell(c, x, y, 9 * large, 9 * large, f.eyeC); for (const k of [-1, 1]) trait(c, [[x - 3.4, y - 3.4 * k, .9], [x + 3.4, y + 3.4 * k, .9]], CREME); }
    else { const k = f.eyes === 'points' ? .82 : 1.12, rx = 4.5 * k * large, ry = 6.4 * k * large; ell(c, x, y, rx, ry, NUIT); if (f.eyes !== 'points' && f.eyeC !== '#4b2e1e') { c.save(); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.clip(); c.beginPath(); c.arc(x, y + ry * .95, rx * .95, 0, TAU); c.fillStyle = G(f.eyeC); c.fill(); c.restore(); } dot(c, x + 1.5, y - ry * .4, rx * .36, '#fff8e8'); cils(y - 1); }
    /* sourcils */
    const bc = scr ? L : hum && f.hair !== 'aucun' ? shade(f.hairC, -.35) : shade(f.skin, -.55), q = y - 14 * (cyc ? 1.6 : coul || f.eyes === 'noirs' ? 1.25 : 1) - (large > 1 ? 4 : 0), r = 7.5 * G2;
    if (e === 'fache') trait(c, cyc ? [[x - r, q - 1, 2.6], [x, q + 5, 3], [x + r, q - 1, 2.6]] : [[x - s * r, q + 5, 2.6], [x + s * r, q - 3, 1.5]], bc);
    else if (e === 'triste' || e === 'peur') trait(c, [[x - s * r, q - 5, 1.8], [x, q - 3, 2], [x + s * r, q + 3, 1]], bc);
    else if (hum || e === 'surpris') { const h = e === 'surpris' ? -4 : 0; trait(c, [[x - r, q + 2 + h, .6], [x, q - 1.5 + h, 1.7], [x + r, q + 1.5 + h, .6]], bc); }
    c.restore();
  }
  if (e === 'triste' && !scr) { const k = (t * .6) % 1, j = dec(-1), Y = y + 9 + k * 24 + j[1], x = xs[0] - 6 + j[0]; c.save(); c.globalAlpha *= 1 - k * k; plat(c, [[x, Y - 6], [x + 4, Y + 2], [x, Y + 6], [x - 4, Y + 2]], '#4f9fc0'); c.restore(); }
  if (hum && !cyc && !(f.acc || []).includes('barbe')) trait(c, [[x0 + 1, HY + 4, .5], [x0 + 5, HY + 11, 1.5], [x0 - .5, HY + 12, .6]], shade(f.skin, -.3)); else if (hum && !cyc) ell(c, x0 + 1, HY + 11, 6, 5, shade(f.skin, -.14));
  if (!(f.acc || []).includes('barbe')) { if (R) { c.save(); c.translate(x0 + R.B[0], HY + 26 + R.B[1]); c.scale(R.tb, R.tb); c.translate(-x0, -HY - 26); } bouche(c, f, p, d, HY + 24); if (R) c.restore(); }
  else { bouche.barbe = p; }
  if (e === 'dort') { c.fillStyle = G('#4f6f93'); for (let i = 0; i < 3; i++) { const k = (t * .4 + i / 3) % 1; c.globalAlpha = 1 - k; c.font = `900 ${16 + k * 18}px ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",sans-serif`; c.fillText('z', d.rx - 4 + k * 26, HY - d.ry + 10 - k * 44); } }
  c.restore();
}
function bouche(c, f, p, d, y) {
  const barbe = (f.acc || []).includes('barbe'); if (barbe) p = bouche.barbe || p; const e = p.expr || 'content', m = p.mouth || 0, scr = f.eyes === 'ecran', x = 4, mus = f.mouth === 'museau', L = scr ? f.eyeC : barbe ? PRUNE : '#8a2f33';
  if (mus) { const b = f.belly || CREME; tache(c, [[x - 24, HY + 17], [x, HY + 7], [x + 24, HY + 17], [x + 20, HY + 33], [x, HY + 38], [x - 20, HY + 33]], b, .1, .5); if (f.ears === 'chat') for (const s of [-1, 1]) for (const j of [0, 1]) effile(c, [[x + s * 24, HY + 20 + j * 5], [x + s * 44, HY + 17 + j * 8], [x + s * 64, HY + 15 + j * 13]], .9, CREME); y = HY + 26; }
  const nez = () => { if (mus) plat(c, [[x - 6, HY + 11], [x + 6, HY + 11], [x, HY + 18]], ['chat', 'lapin'].includes(f.ears) ? '#a8323a' : NUIT); };
  const ouverte = pts => { c.beginPath(); graine = 11; trace(c, courbe(pts, true, 6), true, .5); c.fillStyle = scr ? L : G(PRUNE); c.fill(); if (scr) return; const [a, b, w, h] = boiteDe(pts); c.save(); c.clip(); c.beginPath(); c.ellipse(x, b + h + 1, w * .32, h * .42, 0, 0, TAU); c.fillStyle = G(CORAIL); c.fill(); if (h > 7) { c.fillStyle = '#fff6e4'; if (f.mouth === 'dents') for (let i = -3; i < 4; i++) { c.beginPath(); c.moveTo(x + i * 7 - 3.6, b - 1); c.lineTo(x + i * 7 + 3.6, b - 1); c.lineTo(x + i * 7, b + Math.min(9, h * .5)); c.fill(); } else c.fillRect(a, b - 2, w, h * .3 + 2); } c.restore(); };
  if (m > .06) { const w = 8 + m * 4, h = 2 + m * 10; ouverte([[x - w, y], [x, y - 2 - h * .25], [x + w, y], [x + w * .6, y + h], [x, y + h * 1.25], [x - w * .6, y + h]]); }
  else if (e === 'rire') ouverte([[x - 15, y - 4], [x - 5, y - 1.5], [x + 5, y - 1.5], [x + 15, y - 5], [x + 11, y + 9], [x, y + 14], [x - 11, y + 9]]);
  else if (e === 'surpris') ouverte([[x - 6, y + 3], [x, y - 5], [x + 6, y + 3], [x, y + 11]]); else if (e === 'dort') ouverte([[x - 3.4, y + 3], [x, y - 1], [x + 3.4, y + 3], [x, y + 7]]);
  else if (e === 'peur') trait(c, [[x - 13, y + 4, 1], [x - 8, y, 1.8], [x - 3, y + 5, 1.8], [x + 3, y, 1.8], [x + 8, y + 5, 1.8], [x + 13, y + 1, 1]], L);
  else if (e === 'triste' || e === 'fache') trait(c, [[x - 10, y + 6, .8], [x, y, 2.2], [x + 10, y + 6, .8]], L);
  else if (mus) trait(c, [[x - 10, y - 1, .6], [x - 7, y + 2.6, 1.3], [x - 3, y + 2.6, 1.6], [x, y - 1.5, 1.3], [x + 3, y + 2.6, 1.6], [x + 7, y + 2.6, 1.3], [x + 10, y - 1, .6]], L);
  else trait(c, [[x - 11, y - 2, .7], [x - 1, y + 3.4, 2], [x + 11, y - 3, .7]], L);
  if (m <= .06 && !['surpris', 'dort', 'rire'].includes(e) && ['croc', 'dents'].includes(f.mouth)) for (const s of f.mouth === 'croc' ? [-1, 1] : [-1, 0, 1]) plat(c, [[x + s * 6 - 3, y + 1], [x + s * 6 + 3, y + 1], [x + s * 6, y + 8]], '#fff6e4');
  nez();
}

