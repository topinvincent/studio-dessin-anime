// Le repas de Pilou : il attrape, croque, mâche, avale (on voit la bouchée descendre), puis rote, et parfois pète.
const lisse = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const cloche = (t, a, b) => t <= a || t >= b ? 0 : Math.sin((t - a) / (b - a) * Math.PI);
const alea = (a, b) => a + Math.random() * (b - a);
const T = 256;

function dessin(f) { const c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d'); g.translate(T / 2, T / 2); f(g); return c; }
const rond = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
function grad(g, r, ...c) { const d = g.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r); c.forEach((k, i) => d.addColorStop(i / (c.length - 1), k)); return d; }
export const PLATS = {
  cookie: { mie: ['#c98a45', '#8a5426', '#4a2a18'], dedans: '#d9a35e', bol: [.42, .23, .1], dit: ['Crounch ! Le meilleur cookie du monde !', 'Miam ! Il y avait plein de pépites !'], image: () => dessin(g => {
    g.fillStyle = grad(g, 116, '#eebb74', '#d2944c', '#9a5e2a'); g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.2832, r = 110 + 3 * Math.sin(a * 7) + 2 * Math.sin(a * 13); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill();
    for (let i = 0; i < 70; i++) { const a = i * 2.4, r = Math.sqrt(i / 70) * 100; rond(g, Math.cos(a) * r, Math.sin(a) * r, 2 + i % 3, i % 2 ? 'rgba(255,225,165,.35)' : 'rgba(110,60,20,.25)'); }
    [[-45, -50, 17], [35, -62, 14], [68, 5, 17], [5, -8, 19], [-68, 18, 14], [-25, 55, 18], [42, 58, 15], [-5, 92, 9], [80, -42, 9]].forEach(([x, y, r]) => { rond(g, x + 2, y + 3, r, 'rgba(80,40,10,.45)'); rond(g, x, y, r, '#4b2a1a'); rond(g, x - r * .3, y - r * .35, r * .3, 'rgba(255,255,255,.35)'); }); }) },
  donut: { mie: ['#ff8fbe', '#e2a765', '#ffffff', '#6fd0ff'], dedans: '#edc07f', bol: [.85, .32, .5], dit: ['Miam ! J\'ai même mangé le trou !', 'Un donut tout rose ! Quel régal !'], image: () => dessin(g => {
    g.fillStyle = grad(g, 116, '#f2c27d', '#d99a50', '#a9682d'); g.beginPath(); g.arc(0, 0, 112, 0, 7); g.arc(0, 0, 32, 0, 7, true); g.fill();
    g.fillStyle = grad(g, 108, '#ffc1dc', '#ff86b8', '#e85d99'); g.beginPath(); for (let i = 0; i <= 80; i++) { const a = i / 80 * 6.2832, r = 97 + 5 * Math.sin(a * 6) + 3 * Math.sin(a * 11); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.arc(0, 0, 41, 0, 7, true); g.fill();
    g.lineCap = 'round'; g.lineWidth = 7; for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 52 + i * 7 % 36, x = Math.cos(a) * r, y = Math.sin(a) * r, b = i * 1.7; g.strokeStyle = ['#fff', '#6fd0ff', '#ffe05c', '#8f6bff', '#6fdc8c'][i % 5]; g.beginPath(); g.moveTo(x - Math.cos(b) * 6, y - Math.sin(b) * 6); g.lineTo(x + Math.cos(b) * 6, y + Math.sin(b) * 6); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 78, 3.6, 4.5); g.stroke(); }) },
  fraise: { mie: ['#ff4a5a', '#ff8a8f', '#ffe08a'], dedans: '#ffb3ae', bol: [.85, .08, .13], dit: ['Miam, une fraise ! Ça coule partout !', 'Hmm, c\'est frais et tout sucré !'], image: () => dessin(g => {
    g.rotate(Math.PI); g.fillStyle = grad(g, 135, '#c91f36', '#f0364a', '#ff6a70'); g.beginPath(); g.moveTo(0, 114); g.bezierCurveTo(-58, 98, -112, 8, -84, -54); g.bezierCurveTo(-58, -92, -20, -78, 0, -76); g.bezierCurveTo(20, -78, 58, -92, 84, -54); g.bezierCurveTo(112, 8, 58, 98, 0, 114); g.fill();
    g.fillStyle = '#ffe08a'; for (let y = -45; y < 95; y += 25) for (let x = -72; x <= 72; x += 29) { const X = x + ((y + 45) / 25 % 2 ? 14 : 0); if (Math.abs(X) < 80 - Math.max(0, y) * .75) { g.beginPath(); g.ellipse(X, y, 3.5, 6, 0, 0, 7); g.fill(); } }
    g.fillStyle = '#4fae4a'; for (let i = -2; i <= 2; i++) { g.save(); g.translate(0, -76); g.rotate(i * .62); g.beginPath(); g.ellipse(0, 24, 13, 32, 0, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(50, 0, 11, 26, -.3, 0, 7); g.fill(); }) },
};

// Moments du repas, en secondes
const BOUCHEES = [.95, 2.1, 3.25], GLOUPS = 4.55, MIAM = 5.7, GARGOUILLE = 6.5, ROT = 7.25;

export class Repas {
  // o : { slime, S, setExpr, SON, fini(plat, gros, pet) }
  constructor(o) { Object.defineProperties(this, Object.getOwnPropertyDescriptors(o)); this.enCours = null; this.images = {}; this.bouts = []; this.rang = Math.random() * 3 | 0;
    const c = this.c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;display:none'; document.body.appendChild(c); this.g = c.getContext('2d'); }
  get occupe() { return !!this.enCours; }
  servir(depuis, gros, pet = Math.random() < .35) {
    if (this.enCours && this.enCours.t < MIAM) return false;
    const noms = Object.keys(PLATS), nom = noms[this.rang++ % noms.length], src = this.images[nom] || (this.images[nom] = PLATS[nom].image()), c = document.createElement('canvas'); c.width = c.height = T; c.getContext('2d').drawImage(src, 0, 0);
    this.enCours = { t: 0, nom, plat: PLATS[nom], c, depuis, gros, pet, fait: new Set(), rot: gros ? 1.35 : .75, dernier: 0, a0: alea(-.4, .4) }; this.setExpr('Affamé'); return true;
  }
  annuler() { const r = this.enCours; if (!r) return; this.enCours = null; this.slime.bol = [0, 0, 0, 0]; if (r.t < BOUCHEES[2] && r.pos) this.bouts.push({ genre: 'plat', c: r.c, x: r.pos[0], y: r.pos[1], r: r.pos[2], vx: 0, vy: 0, a: 0, va: 2, vie: 1.2, age: 0 }); }
  // un instant qui ne se produit qu'une fois
  une(nom, quand, f) { const r = this.enCours; if (r && r.t >= quand && !r.fait.has(nom)) { r.fait.add(nom); f(r); } }
  mordre(r, i) {
    const g = r.c.getContext('2d'), y = -128 + [72, 142, 300][i]; g.save(); g.translate(T / 2, T / 2); g.globalCompositeOperation = 'source-atop'; g.fillStyle = r.plat.dedans; const trou = k => { g.beginPath(); for (let n = -3; n <= 3; n++) { g.moveTo(n * 34 + 30, y - 30); g.arc(n * 34, y - 24 - Math.abs(n) * 9 * (i ? .5 : 1), 27 + k, 0, 7); } g.rect(-130, -130, 260, Math.max(0, y + 130 - 40)); g.fill(); };
    trou(9); g.globalCompositeOperation = 'destination-out'; trou(0); g.restore();
    this.SON.croque(r.nom === 'fraise'); this.slime.sy.v -= 1.4; this.slime.onde = Math.min(1, this.slime.onde + .35); this.miettes(r, i === 2 ? 14 : 9);
  }
  miettes(r, n) { const [x, y] = this.bouche(-.08), z = this.slime.vue().z; for (let i = 0; i < n; i++) this.bouts.push({ genre: 'miette', x: x + alea(-.16, .16) * z, y, r: alea(.012, .034) * z, vx: alea(-.9, .9) * z, vy: alea(-1.6, -.2) * z, a: 0, va: 0, vie: alea(.6, 1), age: 0, coul: r.plat.mie[Math.random() * r.plat.mie.length | 0] }); }
  nuage(lx, ly, vx, vy, coul, r) { const s = this.slime, z = s.vue().z, [x, y] = s.ecran(lx, ly), [x2, y2] = s.ecran(lx + vx, ly + vy); this.bouts.push({ genre: 'nuage', x, y, r: r * z, vx: x2 - x, vy: y2 - y, a: 0, va: 0, vie: alea(.9, 1.5), age: 0, coul }); }
  bouche(d = 0, lx = 0) { const s = this.slime; return s.ecran(lx, (s.visY - .36) * s.sy.x + d); }
  // modifie l'expression f juste avant le dessin
  avancer(dt, f, E) {
    const s = this.slime, r = this.enCours; s.bol = [0, 0, 0, 0]; s.cote = 0; if (!r) return;
    if (s.phase || this.S.dort || s.energie > .6) { this.annuler(); return; }
    const t = r.t += dt, finRot = ROT + r.rot, PET = finRot + .75, dPet = .8, fin = r.pet ? PET + dPet + 1.1 : finRot + .5;
    const b = BOUCHEES.findIndex(x => t < x + .12), prochaine = BOUCHEES[b];
    if (t < GLOUPS) {
      this.S.cibleRegard = [0, -.42]; const ouvre = b >= 0 ? lisse((t - prochaine + .42) / .25) * (1 - lisse((t - prochaine + .03) / .1)) : 0;
      if (b > 0 || b < 0) { // mâche, une joue puis l'autre
        const m = Math.sin(t * 15); Object.assign(f, { w: .12 + .025 * m, c: .25, o: .018 + .03 * Math.max(0, m), h: .5, la: 0, de: 0, mo: .35, sk: .3 * Math.sin(t * 7.5), gf: .8 + .5 * Math.abs(m), joue: .8 }); s.cote = .75 * Math.sin(t * 3.7); f.ec += .035 * m;
      }
      if (ouvre > 0) { Object.assign(f, { w: f.w + (.27 - f.w) * ouvre, c: f.c + (.35 - f.c) * ouvre, o: f.o + (.36 - f.o) * ouvre, h: f.h + (.5 - f.h) * ouvre, de: ouvre, la: 0, mo: 0, sk: 0, gf: f.gf * (1 - ouvre) }); f.ec += .1 * ouvre; }
    }
    BOUCHEES.forEach((x, i) => this.une('b' + i, x, () => { this.mordre(r, i); this.setExpr(i ? 'Joues pleines' : 'Se régale'); }));
    [.35, .7].forEach(k => BOUCHEES.forEach((x, i) => this.une('m' + i + k, x + k, () => this.SON.mache())));
    this.une('gl', GLOUPS, () => { this.SON.gloups(); this.setExpr('Se régale'); });
    if (t > GLOUPS) { // la bouchée descend dans son ventre, puis fond
      const e = lisse((t - GLOUPS) / 1.1), y = s.visY - .5 + (.42 - s.visY + .5) * e; s.bol = [.05 * Math.sin(t * 5), y, .3 + .1 * e, .2 * lisse((t - GLOUPS) / .15) * (1 - lisse((t - GLOUPS - 2.4) / 1.4))]; s.bolC = r.plat.bol;
      if (t < GLOUPS + .35) Object.assign(f, { w: .07, c: 0, o: 0, mo: .8, gf: 0 });
    }
    this.une('mi', MIAM, () => { this.setExpr('Se régale'); this.SON.miam(); });
    if (t > MIAM && t < GARGOUILLE) Object.assign(f, { w: .2, c: .75, o: .06, la: 1, gf: 0, sk: .35 * Math.sin((t - MIAM) * 9) });
    this.une('ga', GARGOUILLE, () => { this.setExpr('Perplexe'); this.SON.gargouille(); s.onde = .7; });
    if (t > GARGOUILLE && t < ROT) { this.S.cibleRegard = [0, -.6]; f.gf = 1.3 * lisse((t - GARGOUILLE) / .7); f.ec -= .1 * lisse((t - GARGOUILLE) / .7); }
    this.une('ro', ROT, () => { this.setExpr('Bouche bée'); this.SON.rot(r.rot); s.sy.v += 3.2; s.onde = 1; });
    if (t > ROT && t < finRot) { const k = cloche(t, ROT - .1, finRot + .1); this.S.cibleRegard = [0, .2]; Object.assign(f, { w: .2 + .07 * k, c: -.25, h: .55, o: (.2 + .16 * k) * (1 + .2 * Math.sin(t * 70)), de: 0, la: 1, gf: .3, mo: .3 }); f.ec += .07 * k; f.tremble = Math.max(f.tremble, .8);
      if (t > r.dernier + .06) { r.dernier = t; this.nuage(alea(-.08, .08), s.visY - .4, alea(-1.5, 1.5), alea(-.2, 1.1), 'rgba(190,232,120,', alea(.11, .19) * (r.gros ? 1.35 : 1)); } }
    this.une('ap', finRot + .05, () => { this.setExpr(Math.random() < .5 ? 'Gêné' : 'Pouffe'); });
    if (r.pet) {
      this.une('po', PET - .4, () => this.setExpr('Très concentré')); if (t > PET - .4 && t < PET) f.ec -= .16 * lisse((t - PET + .4) / .3);
      this.une('pe', PET, () => { this.SON.pet(dPet); this.setExpr('Très surpris'); s.sy.v += 2; r.dernier = 0; });
      if (t > PET && t < PET + dPet) { const k = cloche(t, PET - .1, PET + dPet + .1); f.px += .17 * k; f.ec += .06 * k; f.tremble = Math.max(f.tremble, 1); s.onde = Math.max(s.onde, .8 * k);
        if (t > r.dernier + .05) { r.dernier = t; this.nuage(-.72, .16, alea(-1.3, -.5), alea(0, .55), Math.random() < .5 ? 'rgba(165,205,95,' : 'rgba(190,190,90,', alea(.09, .17)); } }
      this.une('pr', PET + dPet + .15, () => { this.setExpr('Mort de rire'); this.SON.rire(); });
    }
    if (t > fin) { this.enCours = null; s.bol = [0, 0, 0, 0]; this.fini(r.plat, r.gros, r.pet); }
  }
  dessiner(dt) {
    const r = this.enCours, plat = r && r.t < BOUCHEES[2] + .12, vu = plat || this.bouts.length; if (this.c.style.display !== (vu ? 'block' : 'none')) this.c.style.display = vu ? 'block' : 'none'; if (!vu) return;
    const k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, g = this.g, s = this.slime, z = s.vue().z; if (this.c.width !== Math.round(W * k) || this.c.height !== Math.round(H * k)) { this.c.width = Math.round(W * k); this.c.height = Math.round(H * k); }
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
    if (plat) {
      const t = r.t, R = .34 * z, i = Math.max(0, BOUCHEES.findIndex(x => t < x + .12)), x = BOUCHEES[i], mord = lisse((t - x + .3) / .26) * (1 - (i < 2 ? lisse((t - x - .02) / .1) : 0)), haut = [0, .19, .37][i];
      const but = this.bouche(-.5 + mord * (.13 + haut) + (1 - mord) * haut * .4), e = lisse(t / .6), arc = -Math.sin(e * Math.PI) * .25 * z; let X = r.depuis[0] + (but[0] - r.depuis[0]) * e, Y = r.depuis[1] + (but[1] - r.depuis[1]) * e + arc, q = R * (.55 + .45 * e); if (i === 2) q *= 1 - .55 * mord * lisse((t - x + .12) / .2);
      r.pos = [X, Y, q]; g.save(); g.translate(X, Y); g.rotate(-s.ang + r.a0 * (1 - e) * 4 + .04 * Math.sin(t * 6)); g.globalAlpha = i === 2 ? 1 - lisse((t - x) / .1) : 1; g.shadowColor = 'rgba(50,25,60,.35)'; g.shadowBlur = 14 * k; g.shadowOffsetY = 6 * k; g.drawImage(r.c, -q, -q, q * 2, q * 2); g.restore();
    }
    const Q = s.Q, gx = Math.sin(Q) * 6 * z, gy = Math.cos(Q) * 6 * z;
    this.bouts = this.bouts.filter(b => (b.age += dt) < b.vie);
    for (const b of this.bouts) { const v = b.age / b.vie;
      if (b.genre === 'nuage') { const fr = Math.exp(-dt * 2.2); b.vx *= fr; b.vy *= fr; } else { b.vx += gx * dt; b.vy += gy * dt; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
      if (b.genre === 'nuage') { const q = b.r * (1 + 1.5 * v), d = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, q), o = .75 * (1 - v) * Math.min(1, v * 9); d.addColorStop(0, b.coul + o + ')'); d.addColorStop(.55, b.coul + o * .7 + ')'); d.addColorStop(1, b.coul + '0)'); g.fillStyle = d; g.beginPath(); g.arc(b.x, b.y, q, 0, 7); g.fill(); }
      else if (b.genre === 'miette') { g.globalAlpha = Math.min(1, (1 - v) * 3); rond(g, b.x, b.y, b.r, b.coul); g.globalAlpha = 1; }
      else { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.drawImage(b.c, -b.r, -b.r, b.r * 2, b.r * 2); g.restore(); } }
  }
}
