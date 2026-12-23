/* ===== Interface ===== */
const ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
let cvQ = [], cvN = 0;
const cv = (w, h, fn, st = '') => { const id = 'cv' + (++cvN); cvQ.push([id, fn, w, h]); return `<canvas id="${id}" width="${w}" height="${h}" style="${st}" aria-hidden="true"></canvas>`; };
function flushCv() { const q = cvQ; cvQ = []; for (const [id, fn, w, h] of q) { const e = document.getElementById(id); if (e) { const c = e.getContext('2d'); c.lineJoin = 'round'; fn(c, w, h); } } }
let toastT = 0; function toast(m, ms = 3200) { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => t.style.display = 'none', ms); }
const persoCv = (f, o = {}) => cv(o.px || 200, o.px || 200, (c, w, h) => { c.scale(w / 200, w / 200); w = h = 200; const hat = (f.acc || []).includes('chapeau') || f.ears === 'lapin'; c.translate(w / 2 - (f.move === 'fauteuil' ? 6 : 0), h - 8); const k = (hat ? 176 / 285 : 184 / 250) / (f.size || 1) * (f.style === 'cube' ? .98 : 1); c.scale(k, k); if (o.zoom) { c.scale(1.7, 1.7); c.translate(0, 92 * (f.size || 1)); } if (o.tf) o.tf(c); drawPerso(c, f, Object.assign({ t: .6 }, o.pose)); });
const objCv = k => cv(200, 200, (c, w, h) => { const o = OBJETS[k], q = Math.min(180 / o.w, 180 / o.h); c.translate(w / 2, h / 2 + o.h * q / 2); c.scale(q, q); o.d(c, { t: .4 }); });
const imageCv = (a, large) => cv(large ? 240 : 200, large ? 135 : 200, (c, w, h) => { const im = imgOf(a); if (!im) return; const k = large ? Math.max(w / im.width, h / im.height) : Math.min(w * .9 / im.width, h * .9 / im.height); c.drawImage(im, (w - im.width * k) / 2, (h - im.height * k) / 2, im.width * k, im.height * k); });
const refCv = (it, o) => it.ref.k === 'o' ? objCv(it.ref.id) : cfgOf(it.ref) ? persoCv(cfgOf(it.ref), o) : cv(200, 200, (c, w, h) => { const b = boxOf(it), q = Math.min(180 / b.w, 180 / b.h); c.translate(100, 100 + b.h * q / 2); c.scale(q, q); drawItem(c, it, { x: 0, y: 0, s: 1, rot: 0, walk: 0, wp: 0, vis: true }, { t: 0 }); });
function seg(a, opts, cur) { return `<div class="seg">${opts.map(([v, n]) => `<button class="btn ${v === cur ? 'on' : ''}" aria-pressed="${v === cur}" data-a="${a}" data-v="${esc(v)}">${n}</button>`).join('')}</div>`; }

/* ---------- Fenêtres ---------- */
let modalClose = null, lastFocus = null;
function modal(html, big, onClose) { if (!$('#modal').classList.contains('show')) lastFocus = document.activeElement; $('#toast').style.display = 'none'; modalClose = onClose || null; $('#modal').innerHTML = `<div class="dlg ${big ? 'big' : ''}">${html}</div>`; $('#modal').classList.add('show'); flushCv(); }
function closeModal() { const f = modalClose; modalClose = null; $('#modal').classList.remove('show'); $('#modal').innerHTML = ''; if (f) f(); if (lastFocus?.isConnected) lastFocus.focus?.({ preventScroll: true }); }
let askOK = null;
function demander(titre, txt, oui, danger = true) { return new Promise(r => { askOK = v => { askOK = null; modalClose = null; closeModal(); r(v); }; modal(`<h1>${esc(titre)}</h1><p>${esc(txt)}</p><div class="acts"><button class="btn" data-a="ask-non">Non, garder</button><button class="btn ${danger ? 'hot' : 'go'}" data-a="ask-oui">${esc(oui)}</button></div>`, false, () => { if (askOK) { askOK = null; r(false); } }); }); }
function demanderTexte(titre, val, ph = '', non = 'Annuler') { return new Promise(r => { askOK = v => { const t = $('#asktxt').value.trim(); askOK = null; modalClose = null; closeModal(); r(v ? t : null); }; modal(`<h1>${esc(titre)}</h1><input type="text" id="asktxt" maxlength="60" value="${esc(val)}" placeholder="${esc(ph)}" aria-label="${esc(titre)}"><div class="acts"><button class="btn" data-a="ask-non">${non}</button><button class="btn go" data-a="ask-oui">${ic('ok')}C'est bon</button></div>`, false, () => { if (askOK) { askOK = null; r(null); } }); $('#asktxt').focus(); $('#asktxt').select(); }); }

/* ---------- État ---------- */
/* si : scène ouverte ; bi : où on se trouve dans ses briques (0 = départ, n = après la brique n) ; br : brique ouverte ; sel : personnage ou objet touché */
let vue = 'ho', ho = 'films', F = null, si = 0, bi = 0, br = null, sel = null, tab = 'decor', itab = 'briques', undo = [], lect = null, chem = null, AT = null, atCat = 'modele', atBack = 'ho', anim = null, avecNext = false, neuf = false, dock = 'persos', pan = null, cat = null;
const S = () => F.scenes[si], SEL = () => sel && F ? itemIn(S(), sel) : null, avance = () => prefs.niveau === 'avance';
const BR = () => br && F ? S().bricks.find(b => b.id === br) : null, bfin = () => S().bricks.length, estPerso = it => !!(it && cfgOf(it.ref)), gens = sc => sc.items.filter(i => cfgOf(i.ref));
const gDebut = (l, i) => { while (i > 0 && l[i]?.avec) i--; return i; }, gFin = (l, i) => { i++; while (l[i]?.avec) i++; return i; }; // un « moment » : [début, fin[ des briques jouées ensemble
const newScene = bg => ({ id: uid(), bg: { k: bg }, meteo: 'beau', trans: 'auto', items: [], bricks: [] });
const newItem = (ref, x, y, s = 1.2, more = {}) => Object.assign({ uid: uid(), ref, x, y, s, flip: false, expr: 'content', hold: null, fx: null, ride: null }, more);
function check() { undo.push(JSON.stringify(F)); if (undo.length > 40) undo.shift(); $('#undo').disabled = false; }
function edited(all) { touch('films', F); drawThumbs(all); }
function show(v) { vue = v; $('#toast').style.display = 'none'; $$('.view').forEach(e => e.classList.toggle('show', e.id === v)); if (v === 'ho') renderHome(); if (v === 'ed') { drawThumbs(true); renderSide(); renderTiroir(); fit(); } }
const etroit = () => matchMedia('(max-width:860px) and (orientation:portrait)').matches;
function fit() {
  const b = $('#scene').getBoundingClientRect(), st = $('#stage'), cine = document.body.classList.contains('cine'), mw = cine ? innerWidth : b.width; let mh = cine ? innerHeight : b.height; if (!cine && etroit()) mh = innerHeight * .42;
  const w = Math.max(100, Math.min(mw, mh * 16 / 9)); st.style.width = w + 'px'; st.style.height = w * 9 / 16 + 'px';
}
addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 300));

/* ---------- Accueil ---------- */
const dateFr = t => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
function sceneCv(sc, w = 480, h = 270) { return cv(w, h, c => { c.scale(w / W, h / H); apercu(c, sc); }); }
function renderHome() {
  const annexe = ho === 'sauver' || ho === 'corbeille'; $('#hotabs').innerHTML = annexe ? `<button class="btn" data-a="ho" data-v="films">${ic('gauche')}Retour</button>` : [['films', 'film', 'Mes films'], ['persos', 'perso', 'Mes personnages']].map(([k, i, n]) => `<button class="btn ${ho === k ? 'on' : ''}" aria-pressed="${ho === k}" data-a="ho" data-v="${k}">${ic(i)}${n}</button>`).join('');
  const fl = [...films.values()].filter(f => !f.del).sort((a, b) => b.updated - a.updated), cl = [...chars.values()].filter(c => !c.del && !fourni(c.id)).sort((a, b) => b.updated - a.updated); let h = '';
  if (!DB.db) h += `<div class="note"><p><b>Ce navigateur ne garde rien en mémoire.</b> Les films seront perdus à la fermeture. Quitte la navigation privée, ou fais une sauvegarde avant de partir.</p></div>`;
  else if (ho === 'films' && meta.changes > 60 && Date.now() - meta.lastBackup > 12 * 864e5) h += `<div class="note"><p><b>Pense à sauvegarder !</b> ${meta.lastBackup ? 'La dernière sauvegarde date du ' + dateFr(meta.lastBackup) + '.' : "Tu n'as pas encore fait de sauvegarde."}</p><button class="btn sun" data-a="ho" data-v="sauver">${ic('sauver')}Sauvegarder</button></div>`;
  if (ho === 'films') h += `<div class="grid"><button class="card new" data-a="nouveaufilm">${ic('plus')}Nouveau film</button>${fl.map(f => `<div class="card"><button class="open" data-a="ouvrir" data-v="${esc(f.id)}">${sceneCv(f.scenes[0])}<b>${esc(f.title)}</b><span class="hint">${f.scenes.length} scène${f.scenes.length > 1 ? 's' : ''}, ${dateFr(f.updated)}</span></button><button class="btn plus" data-a="options" data-k="films" data-v="${esc(f.id)}" aria-label="Copier ou jeter ${esc(f.title)}">${ic('points')}</button></div>`).join('')}</div>`;
  if (ho === 'persos') {
    const dl = [...dessins.values()].filter(d => !d.del).sort((a, b) => b.updated - a.updated), carte = (a, id, img, nom, k) => `<div class="card petit"><button class="open" data-a="${a}" data-v="${esc(id)}">${img}<b>${esc(nom)}</b></button>${k ? `<button class="btn plus" data-a="options" data-k="${k}" data-v="${esc(id)}" aria-label="Autres choix">${ic('points')}</button>` : ''}</div>`;
    h += `<div class="grid petite"><button class="card new sun" data-a="dessin-choix">${ic('crayon')}Dessiner</button><button class="card new" data-a="creerperso">${ic('perso')}Composer un personnage</button>${cl.map(p => carte('modifperso', p.id, persoCv(p.cfg), p.cfg.name || '?', 'chars')).join('')}${dl.map(d => carte('redessiner', d.id, imageCv(d.a, d.sorte === 'decor'), d.name || (d.sorte === 'decor' ? 'Décor' : 'Objet'), 'dessins')).join('')}</div>
    <h2 class="titre2">Déjà là : donne-leur un nom, change-les</h2><div class="grid petite">${Object.keys(PERSOS).map(k => carte('modifperso', 'p_' + k, persoCv(cfgP(k)), cfgP(k).name || '?', chars.has('p_' + k) ? 'fourni' : '')).join('')}</div>`;
  }
  if (ho === 'sauver') h += `<div class="stack" style="max-width:680px;gap:16px"><h1>Garder une copie de tout</h1><p>Tes films s'enregistrent tout seuls sur cet appareil. La sauvegarde crée en plus un fichier avec tes films, tes personnages, tes voix et tes images. Range-le dans iCloud Drive.</p><button class="btn go w" data-a="sauvegarder">${ic('sauver')}Faire une sauvegarde</button><p class="hint">${meta.lastBackup ? 'Dernière sauvegarde : ' + dateFr(meta.lastBackup) : 'Aucune sauvegarde pour le moment.'}</p><h2>Remettre une sauvegarde</h2><p>Sur un nouvel appareil, ou si des films ont disparu. Tes films actuels ne sont pas effacés.</p><button class="btn w" data-a="restaurer">${ic('restaurer')}Choisir un fichier</button></div>`;
  if (ho === 'corbeille') { const d = [...[...films.values()].filter(f => f.del).map(f => ['f', f]), ...[...chars.values()].filter(c => c.del).map(c => ['c', c]), ...[...dessins.values()].filter(c => c.del).map(c => ['d', c])]; h += d.length ? `<div class="grid">${d.map(([k, o]) => `<div class="card">${k === 'f' ? sceneCv(o.scenes[0]) : k === 'd' ? imageCv(o.a) : persoCv(o.cfg)}<b>${esc(k === 'f' ? o.title : (k === 'd' ? o.name : o.cfg.name) || 'Sans nom')}</b><button class="btn go w" data-a="reprendre" data-k="${k}" data-v="${esc(o.id)}">${ic('restaurer')}Reprendre</button></div>`).join('')}</div>${d.some(x => x[0] === 'f') ? `<p style="margin-top:24px"><button class="btn del" data-a="vider">${ic('poubelle')}Effacer ces films pour toujours</button></p>` : ''}` : '<p>La corbeille est vide.</p>'; }
  $('#hobody').innerHTML = h; flushCv();
}

/* ---------- Les scènes ---------- */
let thT = 0;
function drawThumbs(all) {
  if (vue !== 'ed') return; const box = $('#thumbs');
  if (all || box.children.length !== F.scenes.length) { const x = box.scrollLeft; box.innerHTML = F.scenes.map((s, i) => `<button class="th ${i === si ? 'on' : ''}" data-a="scene" data-i="${i}" aria-label="Scène ${i + 1}">${cv(200, 112, c => thumb(c, i))}<b>${i + 1}</b></button>`).join(''); box.scrollLeft = x; flushCv(); }
  else { clearTimeout(thT); thT = setTimeout(() => { const e = $$('#thumbs canvas')[si]; if (e) { const c = e.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); thumb(c, si); } }, 200); }
}
function apercu(c, sc) { const s = etat0(sc); for (const x of s.m.values()) x.vis = true; rendre(c, sc, s, { t: 1.2 }); }
function thumb(c, i) { if (!F?.scenes[i]) return; c.scale(200 / W, 112 / H); apercu(c, F.scenes[i]); }
let rfT = 0; function refreshThumbs() { clearTimeout(rfT); rfT = setTimeout(() => { if (lect) return; if (vue === 'ho') renderHome(); if (vue === 'ed') { drawThumbs(true); renderSide(); renderTiroir(); } }, 150); }
function goScene(i) { finChemin(false); si = clamp(i, 0, F.scenes.length - 1); bi = bfin(); br = null; anim = null; pan = null; cat = null; if (!SEL()) sel = null; drawThumbs(true); renderTiroir(); renderSide(); $$('#thumbs .th')[si]?.scrollIntoView({ inline: 'nearest', block: 'nearest' }); }

/* ---------- Les briques ---------- */
/* famille : couleur et icône */
const KB = { aller: ['move', 'bouger'], entre: ['move', 'entrer'], sort: ['move', 'sortir'], act: ['act', 'courir'], ride: ['act', 'auto'], hold: ['act', 'objet'], say: ['say', 'bulle'], expr: ['face', 'visage'], fx: ['face', 'pluie'], pop: ['face', 'etoile'], size: ['face', 'grandir'], cam: ['cam', 'zoom'], meteo: ['deco', 'pluie'], defile: ['deco', 'defile'], attend: ['deco', 'temps'] };
const PLANS = { gros: 'Gros plan', moyen: 'Plan moyen', groupe: 'Tout le monde', large: 'Voir tout le décor' };
function libelle(b) {
  switch (b.k) {
    case 'aller': return b.v === 'court' ? 'Court' : 'Avance'; case 'entre': return 'Entre'; case 'sort': return 'Sort'; case 'act': return { sauter: 'Saute', danser: 'Danse', saluer: 'Salue', tourner: 'Tourne', tomber: 'Tombe', trembler: 'Tremble', relever: 'Se relève' }[b.act] || 'Bouge';
    case 'say': return b.kind === 'rec' ? 'Ma voix' : `« ${b.text} »`; case 'expr': return EXPR[b.v] || 'Visage'; case 'hold': return b.v ? OBJETS[b.v]?.name || 'Tient' : 'Pose tout'; case 'fx': return EFFETS[b.v] || "Plus d'effet";
    case 'ride': return VEHIC[b.v]?.name || (b.v ? 'Monte avec' : 'Descend'); case 'pop': return b.v ? 'Apparaît' : 'Disparaît'; case 'size': return b.v > 1 ? 'Grandit' : 'Rapetisse'; case 'cam': return PLANS[b.plan]; case 'meteo': return METEOS[b.v]; case 'defile': return b.v === 'stop' ? "Décor s'arrête" : 'Décor défile'; case 'attend': return `Attend ${b.s} s`;
  } return '';
}
const quiDe = b => b.uid && itemIn(S(), b.uid);
function briqueHtml(b, i) { const it = quiDe(b), ch = b.k === 'cam'; return `<button class="bk k-${KB[b.k][0]} ${b.id === br ? 'on' : ''}" data-a="brique" data-v="${b.id}" aria-label="Brique ${i + 1} : ${esc((it ? nomDe(it) + ', ' : '') + libelle(b))}"><span class="deux">${it && !ch ? refCv(it, { px: 88 }) : b.k === 'say' ? ic('voix') : ''}${ic(KB[b.k][1])}${it && ch ? refCv(it, { px: 88 }) : ''}</span><b>${esc(libelle(b))}</b></button>`; }
const sonDe = s => (s.k === 'amb' ? AMB[s.v] : { n: BRUITS[s.v][0] }).n, dessinSon = v => DESSINS_SON[v] || (v === 'magie' ? '✨' : '🎵');
/* la case de la ligne de son, juste au-dessus d'un moment de l'histoire. etat.a : ambiance en cours */
function caseSon(ids, etat) {
  const l = sonsEn(S(), ids), am = l.find(s => s.k === 'amb'), fx = l.filter(s => s.k === 'sfx'), auto = !ids && !am && F.bruits !== false && ambDuDecor(S().bg, S().meteo === 'nuit'); if (am) etat.a = am.v; const c = etat.a && etat.a !== 'silence' ? etat.a : null;
  return `<button class="sonl ${c ? 'amb ' + (AMB[c].emo ? 'emo' : 'lieu') : am ? 'amb rien' : auto || etat.auto ? 'amb auto' : ''} ${am || !ids ? 'debut' : ''}" data-a="son" data-v="${ids ? ids[0] : ''}" aria-label="Sons ${ids ? 'de ce moment' : 'au début'} : ${esc(l.map(sonDe).join(', ') || 'aucun')}">${am ? `<span>${dessinSon(am.v)} ${AMB[am.v].n}</span>` : auto ? (etat.auto = 1, `<span>${dessinSon(auto)} ${AMB[auto].n}</span>`) : ''}${fx.map((s, i) => i > 1 ? '' : `<em>${dessinSon(s.v)}${fx.length > 1 || am ? '' : ' ' + BRUITS[s.v][0]}</em>`).join('')}${fx.length > 2 ? `<em>+${fx.length - 2}</em>` : ''}${l.length || auto ? '' : '<u>+</u>'}</button>`;
}
/* choisir les sons d'un moment : toucher un son l'écoute et le met, toucher encore l'enlève */
let ds = null; const finSon = () => { ds?.m?.stop(); ds?.b?.stop(); clearInterval(ds?.t); ds = null; };
function dlgSon() {
  const l = sonsEn(S(), ds.ids), on = (k, v) => l.some(s => s.k === k && s.v === v), T = (k, v, n) => tile(k === 'amb' ? 'son-amb' : 'son-fx', v, `<i class="emo2">${dessinSon(v)}</i><span>${n}</span>`, on(k, v)), y = $('.dlg')?.scrollTop || 0, cl = modalClose; modalClose = null; const L = S().bricks, n = ds.ids ? 1 + L.slice(0, L.findIndex(b => b.id === ds.ids[0])).filter((b, i) => i === 0 || !b.avec).length : 0;
  modal(`<h1>Quel son ${ds.ids ? 'à la brique ' + n : 'au début de la scène'} ?</h1><p class="hint" style="margin:0">Touche un son pour l'écouter et le mettre. Touche-le encore pour l'enlever.</p><h2>L'ambiance</h2><p class="hint" style="margin:0">Elle dure jusqu'à la prochaine ambiance.</p><div class="tiles sons">${Object.keys(AMB).map(k => T('amb', k, AMB[k].n)).join('')}</div>${Object.keys(GENRES).map(g => `<h2>${GENRES[g]}</h2><div class="tiles sons">${Object.keys(BRUITS).filter(k => BRUITS[k][1] === g).map(k => T('sfx', k, BRUITS[k][0])).join('')}</div>`).join('')}<div class="acts"><button class="btn go" data-a="fermer">${ic('ok')}C'est bon</button></div>`, true, finSon); $('.dlg').scrollTop = y;
}
/* quand des briques disparaissent, leurs sons passent au moment voisin */
function recaler(perdues) { const s = S(); if (!s.sons?.length) return; const l = s.bricks, p = new Set(perdues); for (const x of s.sons) { const i = l.findIndex(b => b.id === x.at); if (i < 0 || !p.has(x.at)) continue; const a = gDebut(l, i), z = gFin(l, i), v = l.slice(a, z).find(b => !p.has(b.id)) || l.slice(z).find(b => !p.has(b.id)) || l.slice(0, a).reverse().find(b => !p.has(b.id)); x.at = v ? v.id : null; } }
function renderStrip() {
  const l = S().bricks, box = $('#briques'), x = box.scrollLeft; const etat = {}; let h = `<div class="dep">${caseSon(null, etat)}<button class="bk depart ${bi === 0 && !br ? 'on' : ''}" data-a="depart">${ic('drapeau')}<b>Départ</b></button></div>`;
  for (let i = 0, n = 1; i < l.length; n++) { const z = gFin(l, i); h += `<div class="etape ${z - i > 1 ? 'duo' : ''} ${i < bi ? '' : 'apres'}">${caseSon(l.slice(i, z).map(b => b.id), etat)}<i>${n}${z - i > 1 ? ' en même temps' : ''}</i>${l.slice(i, z).map((b, k) => briqueHtml(b, i + k)).join('')}</div>`; i = z; }
  box.innerHTML = h; flushCv(); box.scrollLeft = x; requestAnimationFrame(() => (box.querySelector('.bk.on') || (bi === l.length && box.lastElementChild))?.scrollIntoView?.({ inline: 'nearest', block: 'nearest' }));
}
let brEd = null; const pasEd = new Map(), vuesEd = new Map(); // les bruits et les gestes pendant qu'on construit l'histoire
const taireEd = () => { brEd?.stop(); brEd = null; };
function rejouer(b = BR()) { // montre le moment entier (toutes les briques jouées ensemble) sans quitter l'éditeur
  const L = S().bricks, i = L.indexOf(b); if (i < 0) return; taireEd(); unlock(true); const a = gDebut(L, i), z = gFin(L, i), de = etatApres(S(), a); anim = { de, t0: performance.now(), l: L.slice(a, z).map(b => ({ b, D: b.k === 'say' ? 60 : dureeB(b, de) })) }; const me = anim, auto = F.bruits !== false; if (AC) brEd = new Bruiteur([AC.destination]); const B = brEd;
  for (const s of sonsEn(S(), L.slice(a, z).map(b => b.id))) if (s.k === 'sfx') B?.joue(s.v); if (auto) for (const r of me.l) for (const x of bruitsBrique(r.b, quiDe(r.b))) B?.joue(...x);
  for (const r of me.l) {
    if (r.b.k !== 'say') continue; const fin = () => r.D = 0, E = EMO[r.b.emo], av = auto && r.b.uid && E?.avant && r.b.kind !== 'rec' ? E.dur : 0; audioMode('playback'); if (auto && r.b.uid && E?.avant) B?.joue(E.avant, 0, .9, timbre(cfgOf(quiDe(r.b)?.ref || {})));
    if (r.b.kind === 'synth' && me.l.find(x => x.b.kind === 'synth') !== r) r.D = dureeTexte(r.b.text); // l'appareil ne dit qu'une phrase à la fois
    else if (r.b.kind === 'synth') {
      const n = voixVues, muet = () => { r.D = av + dureeTexte(r.b.text); voixMuette(); }, go = () => { if (anim !== me) return; if (!parler(r.b.text, r.b.v, { morceau: (t, d) => { r.txt = t; r.te = d; r.dk = (performance.now() - me.t0) / 1000; }, end: ok => { fin(); if (!ok && anim === me && !document.hidden) voixMuette(); } }, r.b.emo)) muet(); else setTimeout(() => { if (anim === me && r.D && voixVues === n) muet(); }, 2600); };
      if (av) setTimeout(go, av * 1000); else go();
    } else if (r.b.kind === 'rec') { r.D = (r.b.dur || 1) / (V_RATE[r.b.emo] || 1) + .1; loadSon(r.b.a).then(s => { if (s && anim === me) { direEnregistre(s, r.b.emo, [AC.destination]); r.env = s.env; r.t1 = performance.now(); } }).catch(() => { }); } else r.D = 2.2;
  }
}
let dejaDit = 0; function voixMuette() { if (Date.now() - dejaDit < 20000) return; dejaDit = Date.now(); toast('La voix ne marche pas ici. Un adulte peut toucher « Tester les voix » dans les réglages.', 5000); }
function poser(o, sans) { // ajoute une brique : dans le moment ouvert (« en même temps ») ou juste après
  const l = S().bricks; if (l.length >= 150) return toast('Il y a déjà beaucoup de briques. Continue dans une nouvelle scène !'); check(); if (bi) bi = gFin(l, bi - 1); const b = Object.assign({ id: uid() }, o, { avec: !!(avecNext && bi) }); l.splice(bi, 0, b); bi++; br = b.id; avecNext = neuf = false; choisirQui(b); dock = 'hist'; cat = null; edited(); renderTiroir(); renderSide(); if (!sans) rejouer(b); return b;
}
const choisirQui = b => { if (b.k === 'cam') { sel = null; tab = 'cam'; } else if (b.uid) sel = b.uid; else { sel = null; tab = b.k === 'say' ? 'nar' : 'decor'; } };
const changer = (fn, sans) => { const b = BR(); if (!b) return; check(); fn(b); edited(); renderSide(); if (!sans) rejouer(b); };
function ouvrirBrique(id) { const l = S().bricks, i = l.findIndex(b => b.id === id); if (i < 0) return; finChemin(false); avecNext = neuf = false; br = id; bi = gFin(l, i); cat = null; choisirQui(l[i]); renderSide(); rejouer(l[i]); }

/* ---------- Tiroir : personnages et objets à glisser sur la scène ---------- */
function renderTiroir() {
  const l = [...chars.values()].filter(c => !c.del && !fourni(c.id)).sort((a, b) => b.updated - a.updated), dl = k => [...dessins.values()].filter(d => !d.del && d.sorte === k).sort((a, b) => b.updated - a.updated), r = $('#rail'), x = r.dataset.k === dock ? r.scrollLeft : 0, b = S().bg;
  const t = (k, id, h, n) => `<button class="tr" data-a="${k}" data-v="${esc(id)}" data-drop="1">${h}<span>${esc(n)}</span></button>`, n = (a, v, i, t, pale) => `<button class="tr neuf ${pale ? 'pale' : ''}" data-a="${a}" data-v="${v}">${ic(i)}<span>${t}</span></button>`, de = (id, img, nom, on) => `<button class="tr large ${on ? 'on' : ''}" aria-pressed="${!!on}" data-a="decor" data-v="${esc(id)}">${img}<span>${esc(nom)}</span></button>`;
  $('#onglets').innerHTML = [['persos', 'perso', 'Personnages'], ['objets', 'objet', 'Objets'], ['decors', 'image', 'Décors'], ['hist', 'brique', 'Histoire']].map(([k, i, n]) => `<button class="onglet ${dock === k ? 'on' : ''}" aria-pressed="${dock === k}" data-a="dock" data-v="${k}">${ic(i)}<span>${n}</span></button>`).join('');
  $('#tiroir').classList.toggle('cache', dock === 'hist'); $('#strip').classList.toggle('cache', dock !== 'hist'); const hist = dock === 'hist'; if (hist !== !!$('#ed').dataset.h) { $('#ed').dataset.h = hist ? '1' : ''; fit(); } r.dataset.k = dock;
  if (dock === 'persos') r.innerHTML = n('de-ouvrir', 'perso', 'crayon', 'Dessiner') + n('creerperso', '', 'plus', 'Composer', 1) + l.map(c => t('add-c', c.id, persoCv(c.cfg, { px: 140 }), c.cfg.name || '?')).join('') + Object.keys(PERSOS).map(k => t('add-p', k, persoCv(cfgP(k), { px: 140 }), cfgP(k).name || '?')).join('');
  if (dock === 'objets') r.innerHTML = n('de-ouvrir', 'objet', 'crayon', 'Dessiner') + n('titre', '', 'texte', 'Un titre', 1) + dl('objet').map(d => t('add-d', d.id, imageCv(d.a), d.name || 'Mon objet')).join('') + Object.keys(OBJETS).map(k => t('add-o', k, objCv(k), OBJETS[k].name)).join('');
  if (dock === 'decors') r.innerHTML = n('de-ouvrir', 'decor', 'crayon', 'Dessiner') + n('photo', 'bg', 'image', 'Ma photo', 1) + dl('decor').map(d => de('d:' + d.id, imageCv(d.a, 1), d.name || 'Mon décor', b.a === d.a)).join('') + Object.keys(DECORS).map(k => de(k, cv(240, 135, (c, w, h) => decorThumb(c, k, w, h)), DECORS[k].name, b.k === k)).join('');
  flushCv(); r.scrollLeft = x; coach();
}
function coach() { const e = $('#coach'); if (!F) return; e.textContent = S().items.length ? '' : dock === 'persos' ? "Glisse un personnage jusqu'ici" : dock === 'objets' ? "Glisse un objet jusqu'ici" : ''; e.style.display = e.textContent ? 'block' : 'none'; }

/* ---------- Panneau de droite ---------- */
let sideKey = '';
const tile = (a, v, inner, on, cls = '') => `<button class="tile ${on ? 'on' : ''} ${cls}" ${on !== undefined ? `aria-pressed="${!!on}"` : ''} data-a="${a}" data-v="${esc(v)}">${inner}</button>`;
const ROLES = [['cam', 'camera', 'La caméra', "Zoomer, montrer quelqu'un"], ['nar', 'voix', 'Le narrateur', 'Il raconte, on ne le voit pas'], ['decor', 'pluie', 'Le décor', 'Météo, décor qui défile']];
function pQui() { return `<div class="tiles two">${gens(S()).map(i => tile('qui', i.uid, refCv(i, { px: 180 }) + `<span>${esc(nomDe(i))}</span>`)).join('')}</div><div class="stack" style="margin-top:10px">${ROLES.map(([k, i, n, t]) => `<button class="btn w left role" data-a="tab" data-v="${k}">${ic(i)}<span>${n}<small>${t}</small></span></button>`).join('')}</div>`; }
/* ce qu'on peut demander à un personnage, rangé en familles : une seule famille ouverte à la fois */
const FAM = { bouger: ['move', 'Bouger'], parler: ['say', 'Parler'], visage: ['face', 'Visage'], tenir: ['act', 'Tenir, conduire'], magie: ['deco', 'Magie'], zoom: ['cam', 'Zoom'] };
function pFamilles(it) {
  const p = estPerso(it), f = cfgOf(it.ref), im = { bouger: ['bouger', { walk: 1, wp: 1.2 }], parler: ['bulle', { mouth: .8 }, 1], visage: ['visage', { expr: 'rire' }, 1], tenir: ['objet', { hold: 'glace' }], magie: ['etoile', { arms: [2.2, 2.2], expr: 'surpris' }], zoom: ['zoom'] };
  return `<div class="tiles two">${Object.keys(FAM).filter(k => p || !['visage', 'tenir'].includes(k)).map(k => { const [i, pose, z] = im[k]; return tile('famille', k, (p && pose ? persoCv(f, { zoom: !!z, px: 220, pose: Object.assign({ t: .6 }, pose) }) : ic(i)) + `<span>${FAM[k][1]}</span>`, undefined, 'fam k-' + FAM[k][0]); }).join('')}</div>`;
}
function renderSide() {
  if (!F) return; if (!BR()) br = null; const it = SEL(), b = BR(), ed = $('#ed'), croix = `<button class="btn rond" data-a="pan-fin" aria-label="Fermer">${ic('fermer')}</button>`, retour = `<button class="btn rond" data-a="pan-retour" aria-label="Revenir">${ic('gauche')}</button>`; let body = '', foot = '', head = '', cur = '';
  if (it || b) pan = null; else if (avecNext && !pan) pan = 'qui'; const ouvert = !!(it || b || pan), note = avecNext ? `<div class="ensemble">${ic('brique')}<span>Cette brique se jouera <b>en même temps</b>.</span><button class="btn" data-a="avec-non">Annuler</button></div>` : '';
  if (b) {
    const i = S().bricks.indexOf(b), q = quiDe(b); cur = 'b' + b.id; head = `<div class="who k-${KB[b.k][0]}">${ic(KB[b.k][1])}<b class="titre">${esc(libelle(b))}</b><button class="btn rond" data-a="rejouer" aria-label="Revoir">${ic('lire')}</button>${croix}</div>`; body = `<button class="btn go w dici" data-a="dici">${ic('lire')}Lire le film à partir d'ici</button>` + pBrique(b, q, i);
    foot = `<div class="foot"><button class="btn go" data-a="suite">${ic('plus')}Ensuite</button><button class="btn sun" data-a="avec-oui">${ic('plus')}En même temps</button></div>`;
  } else if (it) {
    if (bi === 0 && bfin() && itab === 'briques' && !cat) itab = 'depart'; cur = it.uid + itab + cat; const p = estPerso(it), racine = itab !== 'depart' && !cat, nom = `<b class="titre">${esc(cat ? FAM[cat][1] : itab === 'depart' ? nomDe(it) + ', au départ' : nomDe(it))}</b>`;
    head = `<div class="who">${racine ? '' : retour}${racine && p ? `<button class="btn nom" data-a="nommer" data-v="${esc(idCh(it.ref))}" aria-label="Changer son nom">${nom}${ic('crayon')}</button>` : nom}${croix}</div>`;
    body = itab === 'depart' ? iDepart(it) : cat ? iBriques(it) : pFamilles(it) + `<button class="btn w left discret" data-a="itab" data-v="depart">${ic('drapeau')}Au départ de la scène</button>`;
    foot = racine && !avecNext ? `<div class="foot">${p ? `<button class="btn" data-a="modifperso" data-v="${esc(idCh(it.ref))}">${ic('perso')}Modifier</button>` : ''}<button class="btn del" data-a="enlever">${ic('poubelle')}Enlever</button></div>` : '';
  } else if (pan === 'qui') { cur = 'qui'; head = `<div class="who"><b class="titre">Pour qui est la brique ?</b>${croix}</div>`; body = pQui(); }
  else if (pan) { cur = tab; head = `<div class="who">${retour}<b class="titre">${ROLES.find(r => r[0] === tab)?.[2] || ''}</b>${croix}</div>`; body = { decor: pDecor, cam: pCam, nar: pNar }[tab]?.() || ''; }
  const old = $('#side .pbody')?.scrollTop || 0; $('#side').innerHTML = ouvert ? `${note}${head}<div class="pbody">${body}</div>${foot}` : ''; if (ed.classList.contains('avecpan') !== ouvert) { ed.classList.toggle('avecpan', ouvert); fit(); }
  flushCv(); if (ouvert && cur === sideKey) $('#side .pbody').scrollTop = old; sideKey = cur; ed.classList.toggle('regle', !!b); $('#undo').disabled = !undo.length; renderStrip(); coach();
}
const meteoCv = k => cv(160, 90, (c, w, h) => { c.scale(w / W, h / H); drawDecor(c, { k: 'prairie' }, 1.2, imgOf, 0, +(k === 'nuit')); drawMeteo(c, k, .27, 1, true); drawMeteo(c, k, .27, 1, false); });
const meteoTiles = (a, cur) => `<div class="tiles">${Object.keys(METEOS).map(k => tile(a, k, meteoCv(k) + `<span>${METEOS[k]}</span>`, cur === k)).join('')}</div>`;
function pDecor() { return `<div class="tiles">${bt('b-meteo', 'pluie', 'pluie', 'Changer la météo', 'deco')}${bt('b-defile', 'marche', 'defile', 'Le décor défile', 'deco')}${bt('b-attend', '', 'temps', 'Attendre', 'deco')}</div>${avecNext ? '' : `<h3>La météo au début de la scène</h3>${meteoTiles('meteo0', S().meteo || 'beau')}`}`; }
const planCv = (plan, u, i = bi) => cv(240, 135, (c, w, z) => { c.scale(w / W, z / H); const s = etatApres(S(), i); s.cam = { plan, uid: u }; rendre(c, S(), s, { t: 1.2, cam: true }); });
function pCam() { const l = S().items.filter(o => estPerso(o)); return `<p class="hint" style="margin-top:0">Une brique pour ce que voit la caméra.</p><div class="tiles two">${l.map(o => tile('b-zoom', o.uid, planCv('gros', o.uid) + `<span>Gros plan sur ${esc(nomDe(o))}</span>`, undefined, 'k-cam')).join('')}${l.length ? tile('b-cam', 'groupe', planCv('groupe') + '<span>Tout le monde</span>', undefined, 'k-cam') : ''}${tile('b-cam', 'large', planCv('large') + '<span>Voir tout le décor</span>', undefined, 'k-cam')}</div>`; }
function pNar() { return `<p class="hint" style="margin-top:0">Le narrateur raconte l'histoire, on ne le voit pas.</p><div class="tiles two">${bt('dire', 'synth', 'voix', "Écrire, l'iPad parle", 'say')}${bt('enreg', '', 'micro', 'Ma voix', 'say')}</div>`; }
const decorTiles = (a, cur) => Object.keys(DECORS).map(k => tile(a, k, cv(240, 135, (c, w, h) => decorThumb(c, k, w, h)) + `<span>${DECORS[k].name}</span>`, cur === undefined ? undefined : cur === k)).join('');
const bt = (a, v, icone, n, fam) => tile(a, v, ic(icone) + `<span>${n}</span>`, undefined, 'k-' + fam);
function menuFilm() {
  const s = S(); return `<div id="menufilm"></div><button class="btn w left" data-a="renommer">${ic('crayon')}<span class="titre">${esc(F.title)}</span></button><button class="btn w left sun" data-a="video">${ic('film')}Créer la vidéo du film</button><h3>Musique</h3>${seg('musique', Object.keys(MUSIQUES).map(k => [k, MUSIQUES[k].n]), F.music)}<h3>Bruits automatiques (pas, rires, chutes...)</h3>${seg('bruits', [['1', 'Oui'], ['0', 'Non']], F.bruits === false ? '0' : '1')}<h3>Sous-titres</h3>${seg('subs', [['0', 'Non'], ['1', 'Oui']], F.subs ? '1' : '0')}
  <h3>La scène ${si + 1}</h3><div class="quatre"><button class="btn" data-a="sc-g" ${si ? '' : 'disabled'} aria-label="La mettre avant">${ic('gauche')}</button><button class="btn" data-a="sc-d" ${si < F.scenes.length - 1 ? '' : 'disabled'} aria-label="La mettre après">${ic('droite')}</button><button class="btn" data-a="sc-copie" aria-label="La copier">${ic('copier')}</button><button class="btn del" data-a="sc-del" ${F.scenes.length > 1 ? '' : 'disabled'} aria-label="L'enlever">${ic('poubelle')}</button></div>
  ${avance() && si ? `<h3>Comment elle arrive</h3>${seg('trans', [['auto', 'Auto'], ['coupe', 'Coupe nette'], ['fondu', 'Fondu'], ['volet', 'Volet']], s.trans)}` : ''}<div class="acts"><button class="btn go" data-a="fermer">${ic('ok')}C'est bon</button></div>`;
}
/* les briques qu'on peut donner à un personnage ou à un objet */
const actTile = (a, it, k, on) => { const D = ACTS[k][1], q = { sauter: .25, danser: .1, saluer: .5, tourner: .07, tomber: .5, trembler: .1, relever: .4 }[k], p = estPerso(it); return tile(a, k, p ? persoCv(cfgOf(it.ref), { tf: c => { c.scale(.74, .74); const r = k === 'relever' ? { rot: .8, sx: 1, arms: [1.2, 1.2] } : actPose(k, q * D, D); c.translate(k === 'tomber' ? -110 : k === 'relever' ? -70 : 0, k === 'sauter' ? -34 : k === 'tomber' ? -90 : k === 'relever' ? -60 : -20); c.rotate(r.rot); if (cfgOf(it.ref).dessin) c.scale(r.sx, 1); }, pose: (r => ({ arms: r.arms || (k === 'relever' ? [1.2, 1.2] : null), mains: r.mains, sq: r.sq, tilt: r.tilt, lean: r.lean, expr: r.expr, yaw: 30 + (k === 'tourner' ? 160 : r.tour || 0), th: k === 'tourner' ? 120 : 20, noShadow: true }))(actPose(k, q * D, D)) }) + `<span>${ACTS[k][0]}</span>` : ic('courir') + `<span>${ACTS[k][0]}</span>`, on, 'k-act'); };
function iBriques(it) {
  const p = estPerso(it), im = it.ref.k === 'i', st = etatApres(S(), bi).m.get(it.uid), f = cfgOf(it.ref), marche = p && persoCv(f, { pose: { walk: 1, wp: 1.2, t: .6 } }), court = p && persoCv(f, { pose: { walk: 1, wp: 1.2, run: true, t: .6 } });
  const T = l => `<div class="tiles">${l.join('')}</div>`;
  return {
    bouger: () => T([tile('b-aller', 'marche', (marche || ic('bouger')) + '<span>Avancer</span>', undefined, 'k-move'), tile('b-aller', 'court', (court || ic('courir')) + '<span>Courir</span>', undefined, 'k-move'), st?.rot > .5 ? actTile('b-act', it, 'relever') : '', ...Object.keys(ACTS).filter(k => k !== 'relever' && (p || k !== 'saluer')).map(k => actTile('b-act', it, k)), bt('b-entre', 'g', 'entrer', 'Entrer', 'move'), bt('b-sort', 'd', 'sortir', 'Sortir', 'move')]),
    parler: () => `<div class="stack">${[['dire', 'synth', 'voix', "J'écris, il parle"], ['enreg', '', 'micro', 'Avec ma voix'], ['dire', 'bulle', 'bulle', 'Une bulle, sans voix']].map(([a, v, i, n]) => `<button class="btn w left grand" data-a="${a}" data-v="${v}">${ic(i)}${n}</button>`).join('')}</div>`,
    visage: () => exprTiles('b-expr', it),
    tenir: () => `<h3 style="margin-top:0">Dans sa main</h3>${holdTiles('b-hold', st?.hold || undefined)}<h3>Il conduit</h3>${rideTiles('b-ride', it, st?.ride || undefined, etatApres(S(), bi))}`,
    magie: () => `${p || im ? fxTiles('b-fx', it, st?.fx || undefined) : ''}<div class="tiles" style="margin-top:8px">${bt('b-pop', '1', 'etoile', 'Apparaître', 'face')}${bt('b-pop', '0', 'moins', 'Disparaître', 'face')}${bt('b-size', '1.4', 'grandir', 'Grandir', 'face')}${bt('b-size', '.7', 'petit', 'Rapetisser', 'face')}</div>`,
    zoom: () => `<div class="tiles two">${p ? tile('b-cam', 'gros', planCv('gros', it.uid) + '<span>Gros plan</span>', undefined, 'k-cam') : ''}${tile('b-cam', 'moyen', planCv('moyen', it.uid) + '<span>Un peu plus près</span>', undefined, 'k-cam')}${tile('b-cam', 'large', planCv('large') + '<span>Voir tout</span>', undefined, 'k-cam')}</div>`,
  }[cat]();
}
const pad = (taille, flip) => { const T = { h: ic('haut'), b: ic('bas'), g: ic('gauche'), d: ic('droite') }, a = (v, n) => `<button class="btn hold" data-h="${v}" aria-label="${n}">${T[v]}</button>`, z = (v, n) => taille ? `<button class="btn hold" data-h="${v}" aria-label="${n}">${ic(v === '+' ? 'plus' : 'moins')}</button>` : '<span></span>'; return `<div class="pad"><span></span>${a('h', 'Monter')}<span></span>${a('g', 'Aller à gauche')}${flip ? `<button class="btn" data-a="flip" aria-label="Retourner">${ic('retourner')}</button>` : '<span></span>'}${a('d', 'Aller à droite')}${z('-', 'Plus petit')}${a('b', 'Descendre')}${z('+', 'Plus grand')}</div>`; };
const exprTiles = (a, it, cur) => { const T = l => `<div class="tiles">${l.map(e => tile(a, e, persoCv(cfgOf(it.ref), { zoom: true, pose: { expr: e } }) + `<span>${EXPR[e]}</span>`, cur === e)).join('')}</div>`; return T(Object.keys(EXPR).filter(e => !FOLLES.includes(e))) + '<h3>Têtes folles</h3>' + T(FOLLES); };
const holdTiles = (a, cur) => `<div class="tiles">${tile(a, '', '<span>Rien</span>', !cur)}${Object.keys(OBJETS).filter(k => OBJETS[k].tenir).map(k => tile(a, k, objCv(k) + `<span>${OBJETS[k].name}</span>`, cur === k)).join('')}</div>`;
const fxTiles = (a, it, cur) => `<div class="tiles">${tile(a, '', '<span>Rien</span>', !cur)}${Object.keys(EFFETS).map(k => tile(a, k, cv(180, 180, c => { c.translate(90, 190); c.scale(.62, .62); if (estPerso(it)) { c.save(); c.translate(0, 110); drawPerso(c, cfgOf(it.ref), { t: .6, noShadow: true }); c.restore(); } c.translate(0, -130 * (estPerso(it) ? cfgOf(it.ref).size || 1 : 1)); drawEffet(c, k, 1.3, 190); }) + `<span>${EFFETS[k]}</span>`, cur === k)).join('')}</div>`;
function rideTiles(a, it, cur, S1) {
  const f = cfgOf(it.ref), roule = f.move === 'fauteuil', amis = S().items.filter(o => o.uid !== it.uid && estPerso(o) && VEHIC[S1.m.get(o.uid)?.ride]?.places.length > 1);
  return `<div class="tiles">${tile(a, '', '<span>À pied</span>', !cur)}${amis.map(o => tile(a, 'avec:' + o.uid, refCv(o) + `<span>Monter avec ${esc(leNom(o))}</span>`, cur === 'avec:' + o.uid)).join('')}${Object.keys(VEHIC).filter(k => !(roule && VEHIC[k].debout)).map(k => tile(a, k, cv(200, 200, c => { const v = VEHIC[k], q = Math.min(186 / v.w, 176 / (v.h + (v.vol || 0))); c.translate(100, 190); c.scale(q, q); drawVehicule(c, k, [{ f, p: { t: .6, noShadow: true } }], .3, 0); }) + `<span>${VEHIC[k].name}</span>`, cur === k)).join('')}</div>`;
}
function iDepart(it) {
  const p = estPerso(it); return `<p class="hint" style="margin-top:0">Sa place et son allure au tout début de la scène.</p>${pad(true, it.ref.k !== 't')}
  ${it.ref.k === 't' ? `<h3>Le texte</h3><button class="btn w left" data-a="titre-edit">${ic('crayon')}Changer le texte</button><div class="sw" style="margin-top:8px">${['#ffc93c', '#ffffff', '#ff6b4a', '#5cc8e8', '#8fd36a', '#ff8fab'].map(c => `<button data-a="tcol" data-v="${c}" class="${it.ref.color === c ? 'on' : ''}" style="background:${c}" aria-label="Couleur ${c}"></button>`).join('')}</div>` : ''}
  <h3>Sa place</h3><div class="pair" style="margin:0"><button class="btn" data-a="devant">${ic('devant')}Devant</button><button class="btn" data-a="derriere">${ic('derriere')}Derrière</button></div>
  ${p ? `<h3>Son visage</h3>${exprTiles('d-expr', it, it.expr)}<h3>Son véhicule</h3>${rideTiles('d-ride', it, it.ride, etat0(S()))}<h3>Dans sa main</h3>${holdTiles('d-hold', it.hold)}` : ''}${p || it.ref.k === 'i' ? `<h3>Au-dessus de sa tête</h3>${fxTiles('d-fx', it, it.fx)}` : ''}`;
}
/* les réglages d'une brique */
function pBrique(b, it, i) {
  const vit = seg('r-v', [['marche', 'En marchant'], ['court', 'En courant']], b.v || 'marche'), cotes = seg('r-cote', [['g', 'À gauche'], ['d', 'À droite']], b.cote || 'g'); let h = '';
  if (b.k === 'aller') h = `<p class="hint" style="margin-top:0">Glisse ${it ? esc(leNom(it)) : 'le personnage'} sur l'image jusqu'à sa nouvelle place, ou utilise les flèches.</p>${pad(false, false)}<h3>Comment ?</h3>${vit}${avance() ? `<h3>Son chemin</h3><button class="btn w left" data-a="chemin">${ic('chemin')}${b.path ? 'Refaire son chemin' : 'Tracer son chemin au doigt'}</button>${b.path ? `<button class="btn w del" style="margin-top:8px" data-a="ch-suppr">${ic('poubelle')}Aller tout droit</button>` : ''}` : ''}`;
  if (b.k === 'entre') h = `<h3 style="margin-top:0">Il arrive par où ?</h3>${cotes}<h3>Comment ?</h3>${vit}`; if (b.k === 'sort') h = `<h3 style="margin-top:0">Il part par où ?</h3>${cotes}<h3>Comment ?</h3>${vit}`;
  if (b.k === 'act') h = `<div class="tiles">${Object.keys(ACTS).filter(k => estPerso(it) || k !== 'saluer').map(k => actTile('r-act', it, k, b.act === k)).join('')}</div>`;
  if (b.k === 'say') { const l = gens(S()).filter(o => o.uid !== b.uid); h = `${b.kind === 'rec' ? '' : `<p class="parole">${esc(b.text)}</p><button class="btn w left" data-a="b-dire">${ic('crayon')}Changer le texte${b.kind === 'synth' ? ' ou la voix' : ''}</button>`}${b.kind === 'rec' ? `<button class="btn w left" data-a="re-enreg">${ic('micro')}Enregistrer à nouveau</button>` : ''}<h3>${it ? 'Son émotion' : 'Le ton'}</h3>${emoTiles('r-emo', b.uid, b.emo)}${l.length ? `<h3>Qui répond ?</h3><div class="tiles">${l.map(o => tile('repond', o.uid, refCv(o) + `<span>${esc(nomDe(o))}</span>`)).join('')}</div>` : it ? `<p class="hint">Pour une discussion, glisse un autre personnage sur la scène.</p>` : ''}`; }
  if (b.k === 'expr') h = exprTiles('r-val', it, b.v); if (b.k === 'hold') h = holdTiles('r-val', b.v); if (b.k === 'fx') h = fxTiles('r-val', it, b.v); if (b.k === 'ride') h = rideTiles('r-val', it, b.v, etatApres(S(), i)) + `<p class="hint">Pour qu'il roule : ajoute « Avancer », ou « Le décor défile » pour un long voyage.</p><button class="btn w left" data-a="b-defile" data-v="court">${ic('defile')}Le décor défile</button>`; if (b.k === 'meteo') h = meteoTiles('r-val', b.v);
  if (b.k === 'pop') h = seg('r-pop', [['1', 'Il apparaît'], ['0', 'Il disparaît']], String(+b.v)); if (b.k === 'size') h = seg('r-size', [['0.5', 'Tout petit'], ['0.7', 'Plus petit'], ['1.4', 'Plus grand'], ['2', 'Géant']], String(b.v)); if (b.k === 'attend') h = seg('r-s', [['1', '1 seconde'], ['2', '2 secondes'], ['4', '4 secondes']], String(b.s));
  if (b.k === 'defile') h = `${defilable(S().bg) ? '' : '<p class="note">Ce décor est une pièce fermée, il ne peut pas défiler. Choisis un décor dehors.</p>'}<p class="hint" style="margin-top:0">Le décor avance derrière, et tout le monde marche ou roule sur place.</p>${seg('r-def', [['marche', 'En marchant'], ['court', 'Vite'], ['stop', "S'arrête"]], b.v)}${b.v === 'stop' ? '' : `<h3>Ils vont</h3>${seg('r-dir', [['-1', 'Vers la gauche'], ['1', 'Vers la droite']], String(b.dir || 1))}`}`;
  if (b.k === 'cam') { const l = S().items.filter(o => o.ref.k !== 't'); h = `<div class="tiles two">${Object.keys(PLANS).filter(k => l.length || k === 'large').map(k => tile('r-plan', k, planCv(k, b.uid || gens(S())[0]?.uid || l[0]?.uid, i) + `<span>${PLANS[k]}</span>`, b.plan === k)).join('')}</div>${['gros', 'moyen'].includes(b.plan) && l.length > 1 ? `<h3>Sur qui ?</h3><div class="tiles">${l.map(o => tile('r-qui', o.uid, refCv(o) + `<span>${esc(nomDe(o))}</span>`, o.uid === b.uid)).join('')}</div>` : ''}${avance() ? `<h3>La caméra bouge</h3>${seg('r-net', [['0', 'En douceur'], ['1', "D'un coup"]], b.net ? '1' : '0')}` : '<p class="hint">Le zoom reste jusqu\'à la prochaine brique de caméra.</p>'}`; }
  return `${h}${i ? `<h3>Quand ?</h3>${seg('r-avec', [['0', 'Après celle d\'avant'], ['1', 'En même temps qu\'elle']], b.avec ? '1' : '0')}` : ''}<h3>Cette brique</h3><div class="quatre"><button class="btn" data-a="br-g" ${gDebut(S().bricks, i) ? '' : 'disabled'} aria-label="Jouer avant">${ic('gauche')}</button><button class="btn" data-a="br-d" ${gFin(S().bricks, i) < bfin() ? '' : 'disabled'} aria-label="Jouer après">${ic('droite')}</button><button class="btn" data-a="br-copie" aria-label="Copier">${ic('copier')}</button><button class="btn del" data-a="br-del" aria-label="Enlever cette brique">${ic('poubelle')}</button></div>`;
}

/* ---------- Dessin de l'éditeur ---------- */
let lastDraw = 0, camEd = { x: W / 2, y: H / 2, z: 1 };
function loop(n) {
  requestAnimationFrame(loop); if (lect || document.hidden) return; if (n - lastDraw < (drag || chem || anim ? 14 : 33)) return; lastDraw = n; const t = n / 1000;
  if (vue === 'de') boucleDe(t);
  if (vue === 'at' && AT) { const e = $('#apc'), c = e.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 600, 700); c.translate(300, 640); const k = (AT.cfg.size > 1 ? 1.85 : 2.05); c.scale(k, k); const q = t % 9, ap = q > 6 ? actPose('saluer', q - 6, 2.2) : { arms: null }; c.lineJoin = 'round'; const vr = q > 2 && q < 5 ? suite([[2, 0], [2.4, 0], [4.6, 1], [5, 1]], q) * 360 : 0; drawPerso(c, AT.cfg, { t, yaw: 26 + vr, th: 18 + vr, sq: ap.sq, tilt: ap.tilt, expr: ap.expr, blink: t % 3.7 < .13, arms: ap.arms, mouth: atParle ? Math.abs(Math.sin(t * 11)) * .8 : 0 }); }
  if (vue !== 'ed' || !F) return;
  const st = $('#stage'), c = st.getContext('2d'), k = st.width / W, s = S(), it = SEL(), b = BR(); if (anim && !anim.l.every(r => s.bricks.includes(r.b))) anim = null;
  const zoom = b && ['cam', 'say', 'expr', 'fx'].includes(b.k) || !!anim?.l.some(r => r.b.k === 'cam'); let V, m = {}, dits = {}, bulle = null, i = b ? s.bricks.indexOf(b) : -1; c.setTransform(k, 0, 0, k, 0, 0);
  if (anim) { const q = Math.max(0, (n - anim.t0) / 1000); if (anim.l.every(r => q > r.D)) { anim = null; V = etatApres(s, bi); } else { V = copie(anim.de); for (const { b, D } of anim.l) { if (b.k !== 'say') { if (q > D) appliquer(V, b); else animer(V, anim.de, b, q, D); } else if (q < D) { const r = anim.l.find(r => r.b === b); if (b.kind === 'bulle') bulle = b; if (b.uid) { const lv = r.env ? [r.env[Math.floor((n - r.t1) * .03 * (V_RATE[b.emo] || 1))] || 0] : r.txt ? q - r.dk < r.te && levres(r.txt, q - r.dk, r.te) || [0] : b.kind === 'rec' ? [0] : levres(b.text, q % 2.2, 2) || [0]; m[b.uid] = lv[0]; dits[b.uid] = { k: q, emo: b.emo, vm: lv[1] }; } } } } } else V = etatApres(s, bi);
  if (anim && brEd && F.bruits !== false) bruitsPas(s, V, brEd, pasEd, V.meteo); else brEd?.fin();
  if (b?.k === 'say' && b.kind === 'bulle') bulle = b;
  if (b?.k === 'defile' && b.v !== 'stop' && defilable(s.bg)) { V.off = DEFIL[b.v] * (b.dir || 1) * (t % 1000); for (const x of s.items) if (estPerso(x) || x.ref.k === 'i') { const q = V.m.get(x.uid); if (q.rot) continue; q.walk = 1; q.run = b.v === 'court'; q.wp = Math.abs(V.off) / (20 * q.s); q.flip = b.dir < 0; } }
  camEd = zoom ? camCible(s, V, V.cam) : { x: W / 2, y: H / 2, z: 1 }; const libre = camEd.z === 1;
  rendre(c, s, V, {
    t, mouths: m, dits, vues: vuesEd, cam: zoom, bulle, editeur: true, over: c => {
      if (b?.k === 'aller' && i >= 0 && !chem) { const av = etatApres(s, i), q = av.m.get(b.uid), o = quiDe(b); if (q && o) { if (!anim && Math.hypot(q.x - b.x, q.y - b.y) > 14) drawItem(c, o, q, { t: 0, alpha: .3 }); if (!anim) fleche(c, chemin(b, q)); } }
      if (!zoom && V.cam.plan !== 'large' && !anim) { const v = camCible(s, V, V.cam), w = W / v.z, h = H / v.z; if (v.z > 1.02) { c.lineWidth = 5; c.setLineDash([18, 12]); c.strokeStyle = '#ffc93c'; c.strokeRect(v.x - w / 2, v.y - h / 2, w, h); c.setLineDash([]); c.font = '700 24px sans-serif'; c.fillStyle = '#ffc93c'; c.lineWidth = 5; c.strokeStyle = '#17324d'; c.strokeText('Caméra', v.x - w / 2 + 10, v.y - h / 2 + 30); c.fillText('Caméra', v.x - w / 2 + 10, v.y - h / 2 + 30); } }
      if (it && !chem && libre && !anim) { const q = V.m.get(it.uid), z = boxOf(it, q), w = z.w * q.s + 20, h = z.h * q.s + 20; c.save(); c.translate(q.x, q.y); if (q.rot > .7) c.rotate(q.rot * (q.flip ? -1 : 1)); rrPath(c, -w / 2, -h + 12, w, h, 20); c.lineWidth = 9; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#d8432a'; c.stroke(); c.restore(); }
      if (chem && chem.pts.length > 1) fleche(c, chem.pts);
    }
  });
  if (chem && !chem.pts.length) { box(c, 0, 0, W, 74, 'rgba(23,50,77,.88)'); c.fillStyle = '#fff'; c.font = '700 32px sans-serif'; c.textAlign = 'center'; c.fillText('Trace son chemin avec ton doigt', W / 2, 48); c.textAlign = 'left'; }
}
function fleche(c, p) { if (!p) return; c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; for (const [w, s] of [[13, 'rgba(255,255,255,.85)'], [6, '#d8432a']]) { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.lineWidth = w; c.strokeStyle = s; c.setLineDash(w === 6 ? [4, 16] : []); c.stroke(); } c.setLineDash([]); const z = p[p.length - 1], a0 = p[Math.max(0, p.length - 4)], a = Math.atan2(z[1] - a0[1], z[0] - a0[0]); c.translate(z[0], z[1]); c.rotate(a); c.beginPath(); c.moveTo(14, 0); c.lineTo(-14, -15); c.lineTo(-14, 15); c.closePath(); c.fillStyle = '#d8432a'; c.fill(); c.restore(); }

/* ---------- Doigt sur la scène ---------- */
let drag = null; const stg = $('#stage');
const pt = e => { const r = stg.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height; return { x: camEd.x + (x - W / 2) / camEd.z, y: camEd.y + (y - H / 2) / camEd.z, k: W / r.width }; };
function touche(p) {
  const V = etatApres(S(), bi), hit = i => { const q = V.m.get(i.uid), b = boxOf(i, q), m = 16, dx = p.x - q.x, dy = p.y - q.y; if (q.rot > .7) { const d = q.flip ? -1 : 1; return dx * d > -m && dx * d < b.h * q.s + m && Math.abs(dy + 20) < b.w * q.s / 2 + m; } return Math.abs(dx) < b.w * q.s / 2 + m && dy < m && dy > -b.h * q.s - (VEHIC[q.ride]?.vol || 0) - m; };
  const s = SEL(); if (s && hit(s)) return s; return [...S().items].reverse().find(i => !(estPerso(i) && chauffeur(V, V.m.get(i.uid))) && hit(i));
}
/* ce que le doigt ou les flèches déplacent : l'arrivée d'une brique « Avancer », ou la place de départ */
function cible(it, creer) {
  const b = BR(), L = S().bricks, d = bi && !neuf ? L.slice(gDebut(L, bi - 1), bi).find(x => x.uid === it.uid && ['aller', 'entre'].includes(x.k)) : null; if (b?.k === 'aller' && b.uid === it.uid) return b; const mien = S().bricks.some(x => x.uid === it.uid && ['aller', 'entre', 'sort', 'act', 'ride'].includes(x.k));
  if (bi === 0 || !estPerso(it) && !mien) return it; if (!S().bricks.slice(0, bi).some(x => x.uid === it.uid && ['aller', 'sort'].includes(x.k)) && d?.k === 'entre' && d.uid === it.uid) return it; if (d?.k === 'aller' && d.uid === it.uid) { br = d.id; sel = it.uid; return d; } if (!creer) return null;
  const q = etatApres(S(), bi).m.get(it.uid), n = { id: uid(), k: 'aller', uid: it.uid, x: q.x, y: q.y, v: 'marche', path: null, avec: avecNext && bi > 0 }; if (bi) bi = gFin(L, bi - 1); L.splice(bi, 0, n); bi++; avecNext = neuf = false; br = n.id; sel = it.uid; toast(`Nouvelle brique : ${leNom(it)} avance jusque-là.`); return n;
}
stg.addEventListener('pointerdown', e => {
  if (lect || !e.isPrimary || drag) return; e.preventDefault(); const p = pt(e); try { stg.setPointerCapture(e.pointerId); } catch (x) { }
  if (chem) { drag = { id: e.pointerId, ch: true }; if (!chem.raw.length) chem.raw.push([chem.sx, chem.sy]); chem.raw.push([clamp(p.x, 0, W), clamp(p.y, 0, H)]); return; }
  const it = touche(p); drag = { id: e.pointerId, it: it?.uid, x: p.x, y: p.y, go: false, fixe: camEd.z > 1 };
});
stg.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return; const p = pt(e);
  if (drag.ch) { const l = chem.raw[chem.raw.length - 1]; if (Math.hypot(p.x - l[0], p.y - l[1]) > 12) { chem.raw.push([clamp(p.x, 0, W), clamp(p.y, 30, H)]); chem.pts = lisser(chem.raw); } return; }
  if (!drag.it || drag.fixe || prefs.glisser === 'non') return; const it = itemIn(S(), drag.it); if (!it) return;
  if (!drag.go) { if (Math.hypot(p.x - drag.x, p.y - drag.y) < 16 * p.k) return; check(); anim = null; const av = sel, ab = br; drag.c = cible(it, true); drag.go = true; drag.x = p.x; drag.y = p.y; drag.ox = drag.c.x; drag.oy = drag.c.y; if (drag.c === it && !(BR()?.uid === it.uid)) br = null; sel = it.uid; if (av !== sel || ab !== br) renderSide(); }
  drag.c.x = clamp(drag.ox + p.x - drag.x, -60, W + 60); drag.c.y = clamp(drag.oy + p.y - drag.y, 40, H + 80); if (drag.c.path) drag.c.path = null;
});
const lacher = e => {
  if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (d.ch) return;
  if (d.go) { edited(); renderSide(); return; } if (e.type === 'pointercancel') return;
  const n = d.it || null; if (n !== sel || br || pan) { sel = n; br = null; pan = null; cat = null; if (bi) bi = gFin(S().bricks, bi - 1); anim = null; itab = bi === 0 && bfin() ? 'depart' : 'briques'; renderSide(); }
};
stg.addEventListener('pointerup', lacher); stg.addEventListener('pointercancel', lacher);
function lisser(r) { // points réguliers puis moyenne glissante : gomme les tremblements
  const L = [0]; for (let i = 1; i < r.length; i++) L.push(L[i - 1] + Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1])); const T = L[L.length - 1]; if (T < 40) return []; const n = clamp(Math.round(T / 30), 6, 60); let p = [], j = 1;
  for (let i = 0; i <= n; i++) { const q = T * i / n; while (j < r.length - 1 && L[j] < q) j++; const k = clamp((q - L[j - 1]) / (L[j] - L[j - 1] || 1), 0, 1); p.push([lerp(r[j - 1][0], r[j][0], k), lerp(r[j - 1][1], r[j][1], k)]); }
  for (let g = 0; g < 4; g++) p = p.map((q, i) => i && i < n ? [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4] : q); return p.map(q => q.map(v => Math.round(v)));
}
/* sortir un personnage du tiroir : on glisse vers le haut (de côté, la liste défile), ou on le touche */
let td = null; const finTd = () => { td?.g?.remove(); td = null; $('#scene').classList.remove('depot'); };
$('#rail').addEventListener('pointerdown', e => { const b = e.target.closest('[data-drop]'); if (!b || !e.isPrimary || lect) return; td = { id: e.pointerId, b, x: e.clientX, y: e.clientY, m: e.pointerType === 'mouse' }; });
addEventListener('pointermove', e => {
  if (!td || e.pointerId !== td.id) return; const dx = e.clientX - td.x, dy = e.clientY - td.y;
  if (!td.g) { if (Math.hypot(dx, dy) < 14 || !td.m && Math.abs(dx) > Math.abs(dy) * 1.4) return; const s = td.b.querySelector('canvas'), g = td.g = document.createElement('canvas'); g.width = s.width; g.height = s.height; g.getContext('2d').drawImage(s, 0, 0); g.className = 'fantome'; document.body.append(g); $('#scene').classList.add('depot'); try { $('#rail').setPointerCapture(e.pointerId); } catch (x) { } }
  td.g.style.transform = `translate(${e.clientX - 70}px,${e.clientY - 90}px)`; const r = stg.getBoundingClientRect(); td.ok = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top - 20 && e.clientY < r.bottom; $('#scene').classList.toggle('dessus', td.ok);
});
addEventListener('pointerup', e => { if (!td || e.pointerId !== td.id) return; const d = td, go = d.g, r = stg.getBoundingClientRect(); finTd(); if (!go) return; tdBlock = Date.now(); if (!d.ok) return toast('Lâche-le sur la scène.'); const x = clamp((e.clientX - r.left) * W / r.width, 40, W - 40), y = (e.clientY - r.top) * H / r.height, a = d.b.dataset.a, o = a === 'add-o'; if (a === 'add-d') return ajouter({ k: 'i', a: dessins.get(d.b.dataset.v).a }, clamp(y + 120, 160, 690), 1, { x }); ajouter({ k: a.slice(-1), id: d.b.dataset.v }, clamp(y + (o ? OBJETS[d.b.dataset.v].h * .55 : 130), o ? 120 : 420, 690), o ? 1.15 : 1.2, { x }); });
addEventListener('pointercancel', e => { if (td && e.pointerId === td.id) finTd(); }); let tdBlock = 0; $('#rail').addEventListener('contextmenu', e => e.preventDefault());
function finChemin(ok) { if (!chem) return; const b = BR(); if (ok && b?.k === 'aller' && chem.pts.length > 2) { check(); b.path = chem.pts; const z = chem.pts[chem.pts.length - 1]; b.x = z[0]; b.y = z[1]; edited(); rejouer(b); } chem = null; $('#scene').classList.remove('path'); }

/* flèches maintenues */
let holdT = 0;
const viseFleches = () => { const b = BR(); return b ? b.k === 'aller' ? b : null : SEL() && (itab === 'depart' || !bfin()) ? SEL() : null; };
function bouge(v) { const o = viseFleches(); if (!o) return; anim = null; const p = prefs.pas; if (v === 'g') o.x -= p; if (v === 'd') o.x += p; if (v === 'h') o.y -= p; if (v === 'b') o.y += p; if (v === '+') o.s *= 1.1; if (v === '-') o.s /= 1.1; if (o.s) o.s = clamp(o.s, .25, 4); if (o.path) o.path = null; o.x = clamp(o.x, -60, W + 60); o.y = clamp(o.y, 40, H + 80); }
document.addEventListener('pointerdown', e => { const b = e.target.closest?.('[data-h]'); if (!b || !viseFleches()) return; e.preventDefault(); check(); bouge(b.dataset.h); clearInterval(holdT); const go = Date.now(); holdT = setInterval(() => { if (!b.isConnected) return finHold(); if (Date.now() - go > 480) bouge(b.dataset.h); }, 130); });
const finHold = () => { if (holdT) { clearInterval(holdT); holdT = 0; if (F && vue === 'ed') edited(); } };
['pointerup', 'pointercancel', 'blur'].forEach(t => addEventListener(t, finHold));

/* changer l'ordre des scènes et des briques : appui long puis glisser */
let sd = null, sdBlock = 0, sdId = null;
function rangeable(boite, cl, mot, fini) {
  const box = $(boite); box.addEventListener('pointerdown', e => { const b = e.target.closest(cl); if (!b || !e.isPrimary) return; sd = { box, cl, fini, b, i: [...box.querySelectorAll(cl)].indexOf(b), x: e.clientX, on: false, t: setTimeout(() => { if (sd) { sd.on = true; sdId = b.dataset.v; b.classList.add('drag'); toast(mot, 1800); } }, 420) }; });
  box.addEventListener('touchmove', e => { if (sd?.on) e.preventDefault(); }, { passive: false }); box.addEventListener('contextmenu', e => e.preventDefault());
}
addEventListener('pointermove', e => {
  if (!sd) return; if (!sd.on) { if (Math.abs(e.clientX - sd.x) > 24) { clearTimeout(sd.t); sd = null; } return; } const r0 = sd.box.getBoundingClientRect(); if (e.clientX < r0.left + 50) sd.box.scrollLeft -= 14; if (e.clientX > r0.right - 50) sd.box.scrollLeft += 14;
  const el = document.elementFromPoint(clamp(e.clientX, r0.left + 4, r0.right - 4), r0.top + r0.height / 2);
  if (sd.cl === '.th') { const o = el?.closest?.('.th'); if (o && o !== sd.b) { const r = o.getBoundingClientRect(); e.clientX < r.left + r.width / 2 ? o.before(sd.b) : o.after(sd.b); } return; }
  const g = el?.closest?.('.etape'); if (!g || !sd.box.contains(g) || g.querySelectorAll('.bk').length === 1 && g.contains(sd.b)) return; const r = g.getBoundingClientRect(), k = Math.min(30, r.width * .24), seul = () => { const n = document.createElement('div'); n.className = 'etape'; n.innerHTML = '<i>...</i>'; n.append(sd.b); return n; }, vieux = sd.b.parentNode;
  if (e.clientX < r.left + k) g.before(seul()); else if (e.clientX > r.right - k) g.after(seul()); else { const o = el.closest('.bk'); if (o === sd.b) return; if (o) { const q = o.getBoundingClientRect(); e.clientX < q.left + q.width / 2 ? o.before(sd.b) : o.after(sd.b); } else g.append(sd.b); }
  for (const x of new Set([vieux, g])) { const n = x.querySelectorAll('.bk').length; if (!n) x.remove(); else x.classList.toggle('duo', n > 1); }
});
const finSd = () => { if (!sd) return; clearTimeout(sd.t); const d = sd; sd = null; if (!d.on) return; sdBlock = Date.now(); const to = [...d.box.querySelectorAll(d.cl)].indexOf(d.b); check(); const av = undo[undo.length - 1]; d.fini(d.i, to); if (JSON.stringify(F) === av) undo.pop(); else edited(true); drawThumbs(true); renderSide(); };
addEventListener('pointerup', finSd); addEventListener('pointercancel', finSd);
rangeable('#thumbs', '.th', 'Glisse la scène à sa nouvelle place.', (a, z) => { const [s] = F.scenes.splice(a, 1); F.scenes.splice(z, 0, s); si = z; bi = bfin(); br = null; sel = null; });
rangeable('#briques', '.bk[data-v]', 'Glisse la brique. Sur une autre brique : elles se jouent en même temps.', () => { const l = S().bricks, m = new Map(l.map(b => [b.id, b])), n = []; for (const g of $$('#briques .etape')) $$('.bk', g).forEach((e, k) => { const b = m.get(e.dataset.v); b.avec = k > 0; n.push(b); }); S().bricks = n; const b = m.get(sdId); br = b.id; bi = gFin(n, n.indexOf(b)); choisirQui(b); });

/* ---------- Lecture et vidéo ---------- */
let wake = null;
async function lire(o = {}) {
  if (lect) return; anim = null; taire(); taireEd(); unlock(); audioMode('playback'); lect = 'prep'; $('#toast').style.display = 'none'; const st = $('#stage'); document.body.classList.add('cine'); document.body.classList.toggle('discret', !!o.discret); st.width = o.w || 1600; st.height = st.width * 9 / 16; fit();
  try { wake = await navigator.wakeLock?.request('screen'); } catch (e) { }
  if (lect !== 'prep') return;
  if (o.compte) for (const n of [3, 2, 1]) { $('#compte').style.display = 'flex'; $('#compte').textContent = n; await sleep(900); } $('#compte').style.display = 'none';
  const film = clone(F); if (o.subs) film.subs = true; if (o.from == null) o.from = 0; if (o.only) film.scenes = film.scenes.slice(0, o.from + 1);
  const L = new Lecteur(film, st, Object.assign({}, o, { suivre: o.dest || o.discret ? null : suivreLecture, onEnd: f => { o.avant?.(f); lect = null; try { wake?.release(); } catch (e) { } document.body.classList.remove('cine', 'discret', 'barre', 'cache'); st.width = 1600; st.height = 900; fit(); drawThumbs(true); o.onEnd?.(f); } }));
  await L.prepare(); if (lect !== 'prep') return; lect = L; L.start(); if (!o.dest && !o.discret) montrerBarre(); return L;
}
function arreter() { if (lect === 'prep') { lect = null; document.body.classList.remove('cine', 'discret', 'barre', 'cache'); $('#stage').width = 1600; $('#stage').height = 900; fit(); } else lect?.stop(false); }
stg.addEventListener('click', () => { if (!lect) return; if (document.body.classList.contains('discret')) document.body.classList.remove('discret'); else if (document.body.classList.contains('barre')) reveil(); });
/* ---------- Barre de progression ---------- */
let bTire = false, bVu = 0, bCle = '';
const mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'), reveil = () => { bVu = Date.now(); document.body.classList.remove('cache'); };
function montrerBarre() { const T = lect.plan.total; bCle = ''; $('#lcrep').innerHTML = lect.plan.filter(m => !m.n && m.t).map(m => `<i style="left:${m.t / T * 100}%"></i>`).join(''); document.body.classList.add('barre'); reveil(); }
function suivreLecture(L) {
  if (!L.plan || !document.body.classList.contains('barre')) return; const T = L.plan.total, t = L.temps, c = mmss(t) + L.pause + L.mo; if (!bTire) $('#lcfait').style.width = t / T * 100 + '%'; $('#lcrond').style.left = $('#lcfait').style.width;
  if (c !== bCle) { bCle = c; $('#lct').textContent = mmss(t) + ' / ' + mmss(T); $('#lcpause').innerHTML = ic(L.pause ? 'lire' : 'pause'); $('#lcpause').setAttribute('aria-label', L.pause ? 'Continuer' : 'Pause'); $('#lcpiste').setAttribute('aria-valuenow', Math.round(t / T * 100)); }
  if (!L.pause && !bTire && Date.now() - bVu > 3500) { const s = stg.getBoundingClientRect(), b = $('#lecture').getBoundingClientRect(); if (s.bottom > b.top + 4) document.body.classList.add('cache'); } // la barre ne s'efface que si elle couvre l'image
}
const allerVers = d => { if (!lect?.plan) return; reveil(); lect.aller(d < 0 && lect.temps - lect.plan[lect.mo].t > 1.5 && !lect.pause ? lect.mo : lect.mo + d); }, pauseLecture = v => { if (!lect?.plan) return; reveil(); lect.pauser(v ?? !lect.pause); };
{ const p = $('#lcpiste'); let avant = false; const vise = e => { const r = p.getBoundingClientRect(), P = lect.plan, x = clamp((e.clientX - r.left) / r.width, 0, 1), t = x * P.total; let k = P.length - 1; while (k && P[k].t > t) k--; $('#lcfait').style.width = x * 100 + '%'; if (k !== lect.mo) lect.aller(k); reveil(); };
  p.addEventListener('pointerdown', e => { if (!lect?.plan || bTire) return; e.preventDefault(); bTire = e.pointerId + 1; try { p.setPointerCapture(e.pointerId); } catch (x) { } avant = !!lect.pause; lect.pauser(true); vise(e); });
  p.addEventListener('pointermove', e => { if (bTire === e.pointerId + 1 && lect?.plan) vise(e); });
  const fin = e => { if (bTire !== e.pointerId + 1) return; bTire = false; if (lect?.plan && !avant) lect.pauser(false); }; p.addEventListener('pointerup', fin); p.addEventListener('pointercancel', fin); }
async function exporter() {
  const mimes = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'], st = $('#stage'), mt = window.MediaRecorder && mimes.find(m => MediaRecorder.isTypeSupported(m));
  if (!mt || !st.captureStream) { closeModal(); return toast("Cet appareil ne sait pas créer la vidéo ici. Utilise plutôt « Filmer l'écran ».", 5000); }
  closeModal(); unlock(); const dest = AC ? AC.createMediaStreamDestination() : null, bits = []; let rec = null;
  const L = await lire({ w: 1280, dest, muet: true, subs: true, avant: fini => { if (!rec) return; if (!fini) { rec.onstop = null; rec.stop(); toast('Vidéo annulée.'); return; } rec.stop(); } }); if (!L) return;
  const stream = new MediaStream([...st.captureStream(30).getVideoTracks(), ...(dest ? dest.stream.getAudioTracks() : [])]);
  try { rec = new MediaRecorder(stream, { mimeType: mt, videoBitsPerSecond: 6e6, audioBitsPerSecond: 128000 }); } catch (e) { arreter(); return toast("La vidéo n'a pas pu démarrer."); }
  rec.ondataavailable = e => e.data.size && bits.push(e.data);
  rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); const ext = mt.includes('mp4') ? 'mp4' : 'webm', b = new Blob(bits, { type: mt.split(';')[0] }); if (b.size < 2000) return toast("La vidéo est vide. Essaie « Filmer l'écran ».", 5000); proposer(b, fichier(F.title) + '.' + ext, 'Ta vidéo est prête !', 'video'); }; rec.start(1000);
}
const fichier = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'film';
let pret = null;
function proposer(blob, nom, titre, kind, done) { const url = URL.createObjectURL(blob); pret = { file: new File([blob], nom, { type: blob.type }), url, nom, done }; modal(`<h1>${esc(titre)}</h1>${kind === 'video' ? `<video src="${url}" controls playsinline style="width:100%;max-height:44vh;border-radius:16px;background:#000"></video>` : `<p>Touche « Enregistrer », puis « Enregistrer dans Fichiers » et choisis iCloud Drive.</p>`}<div class="acts"><button class="btn" data-a="fermer">Fermer</button><button class="btn go" data-a="livrer">${ic('sauver')}Enregistrer</button></div>`, false, () => { setTimeout(() => URL.revokeObjectURL(url), 60000); }); }

/* ---------- Dire quelque chose ---------- */
let dl = null;
function voixDe(u) { const it = u && itemIn(S(), u); if (!it) return clone(F.voix?.narrateur || VOIX.femme && { v: 'femme', pitch: 1, rate: 1 }); const k = it.ref.k + (it.ref.id || it.ref.a || ''); return clone(F.voix?.[k] || cfgOf(it.ref)?.voice || { v: 'femme', pitch: 1.2, rate: 1 }); }
function voixUI(v, pre) {
  const st = (k, a, b, mn, mx) => { const n = Math.round((v[k] - mn) / (mx - mn) * 8); return `<div class="step"><button class="btn" data-a="${pre}-${k}" data-v="-" aria-label="${a}">${ic('moins')}</button><div class="lab">${a} ... ${b}<div class="pips">${[...Array(9)].map((_, i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div></div><button class="btn" data-a="${pre}-${k}" data-v="+" aria-label="${b}">${ic('plus')}</button></div>`; };
  const l = voixFr(); return `${seg(pre + '-voix', Object.keys(VOIX).map(k => [k, VOIX[k].n]), v.v)}${st('pitch', 'grave', 'aigu', 0, 2)}${st('rate', 'lent', 'rapide', .5, 1.6)}${l.length > 1 ? `<label class="hint">Voix de l'appareil<select data-c="${pre}-uri"><option value="">Choix automatique</option>${l.map(x => `<option value="${esc(x.voiceURI)}" ${v.uri === x.voiceURI ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : ''}${l.length ? '' : `<p class="hint">La liste des voix n'est pas encore arrivée. Touche « Écouter » pour essayer.</p>`}`;
}
function regleVoix(v, k, val) { if (k === 'voix') { v.v = val; v.pitch = VOIX[val].pitch; v.rate = VOIX[val].rate; delete v.uri; } else if (k === 'uri') { if (val) v.uri = val; else delete v.uri; } else { const [mn, mx] = k === 'pitch' ? [0, 2] : [.5, 1.6]; v[k] = clamp(v[k] + (val === '+' ? 1 : -1) * (mx - mn) / 8, mn, mx); } }
const emoTiles = (a, u, cur) => { const it = u && itemIn(S(), u), p = it && estPerso(it); return `<div class="tiles emos">${Object.keys(EMO).map(k => tile(a, k, (p ? persoCv(cfgOf(it.ref), { zoom: true, px: 120, pose: { expr: EMO[k].x, mouth: k === 'cri' ? .9 : 0, emo: k, vm: 'A' } }) : '') + `<span>${EMO[k].n}</span>`, (cur || 'normal') === k)).join('')}</div>`; };
function dlgDire() { const it = dl.uid && itemIn(S(), dl.uid), y = $('.dlg')?.scrollTop || 0; modal(`<h1>${dl.kind === 'bulle' ? 'Dans la bulle' : it ? `Que dit ${esc(leNom(it))} ?` : 'Que raconte le narrateur ?'}</h1><textarea id="dltxt" maxlength="300" placeholder="Écris ou dicte ici" aria-label="Le texte">${esc(dl.text)}</textarea><h2>Comment ?</h2>${emoTiles('dl-emo', dl.uid, dl.emo)}${dl.kind === 'synth' ? dl.regle ? `<h2>Sa voix</h2>${voixUI(dl.v, 'dl')}` : `<button class="btn w left" data-a="dl-regle">${ic('reglage')}Changer sa voix (${VOIX[dl.v.v]?.n || 'Voix'})</button>` : ''}<div class="acts"><button class="btn" data-a="fermer">Annuler</button>${dl.kind === 'synth' ? `<button class="btn sun" data-a="dl-ecouter">${ic('voix')}Écouter</button>` : ''}<button class="btn go" data-a="dl-ok">${ic('ok')}C'est bon</button></div>`, dl.kind === 'synth', taire); flushCv(); $('.dlg').scrollTop = y; }

/* ---------- Enregistrer sa voix ---------- */
let rc = null;
async function ouvrirMicro() { // la session audio passe en mode micro AVANT la demande, sinon l'iPad coupe le micro
  const net = { echoCancellation: true, noiseSuppression: true, autoGainControl: true }; let err; audioMode('play-and-record');
  for (const [audio, mode] of [[net], [true, 'auto']]) { if (mode) { audioMode(mode); await sleep(300); } try { return await navigator.mediaDevices.getUserMedia({ audio }); } catch (e) { err = e; if (e.name === 'NotAllowedError') break; } } throw err;
}
async function enregistrer(u, b = null) {
  if (!navigator.mediaDevices?.getUserMedia) return toast('Le micro ne marche pas ici. Ouvre la page avec son adresse https dans Safari.', 6000);
  rc?.fin?.(); anim = null; taire(); taireEd(); essaiM?.stop(); clearInterval(essaiT); refaireAC(); // rien ne doit jouer pendant qu'on ouvre le micro
  const me = rc = { u, b, k: uid(), pcm: [], bits: [], pic: 0 }; let stream;
  try { stream = await ouvrirMicro(); } catch (e) { audioMode('playback'); return modal(`<h1>Le micro ne s'ouvre pas</h1>${e.name === 'NotAllowedError' ? `<p>L'iPad refuse le micro à cette page.</p><p>Un adulte peut l'autoriser dans Réglages, Apps, Safari, Micro : « Autoriser ». Ensuite, ferme cette page et rouvre-la.</p>` : `<p>Ferme les autres applications qui utilisent le micro, puis recommence.</p>`}<p class="hint">Pour un adulte : ${esc(e.name)}, ${esc(e.message)}</p><div class="acts"><button class="btn" data-a="fermer">Fermer</button><button class="btn hot" data-a="rec-refaire">${ic('micro')}Recommencer</button></div>`); }
  const piste = stream.getAudioTracks()[0], C = window.AudioContext || window.webkitAudioContext, ac = me.ac = new C(); let coupe = false;
  /* Deux prises en parallèle : le son brut et l'enregistreur du navigateur. Sur certains iPad, l'un des deux reste muet. */
  const src = ac.createMediaStreamSource(stream), sp = ac.createScriptProcessor(4096, 1, 1), zero = ac.createGain(); zero.gain.value = 0; src.connect(sp); sp.connect(zero); zero.connect(ac.destination); ac.resume().catch(() => { });
  let niv = 0; sp.onaudioprocess = e => { const d = e.inputBuffer.getChannelData(0); let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); niv = m; if (me.rec) { me.pic = Math.max(me.pic, m); me.pcm.push(new Float32Array(d)); } };
  const fermer = me.fin = () => { if (coupe) return; coupe = true; me.dead = true; me.rec = false; clearInterval(me.iv); sp.onaudioprocess = null; try { if (me.mr?.state === 'recording') me.mr.stop(); } catch (e) { } try { src.disconnect(); sp.disconnect(); } catch (e) { } stream.getTracks().forEach(t => t.stop()); ac.close().catch(() => { }); audioMode('playback'); };
  modal(`<h1>Prépare-toi</h1><div class="mic" id="micn">3</div><div class="acts"><button class="btn" data-a="fermer">Annuler</button></div>`, false, fermer);
  for (const n of [3, 2, 1]) { if (me.dead) return; $('#micn').textContent = n; await sleep(800); } if (me.dead) return;
  modalClose = null; modal(`<h1>Parle maintenant</h1><div class="mic" id="micn">${ic('micro')}</div><div class="bar"><i id="micb"></i></div><p style="text-align:center" id="mict">0 s</p><div class="acts"><button class="btn hot" style="min-height:92px" data-a="rec-stop">${ic('stop')}J'ai fini</button></div>`, false, fermer);
  try { const mt = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(m => MediaRecorder.isTypeSupported(m)); me.mr = new MediaRecorder(stream, mt ? { mimeType: mt } : {}); me.mr.ondataavailable = e => e.data.size && me.bits.push(e.data); me.mr.start(1000); } catch (e) { me.mr = null; }
  me.rec = true; const t0 = Date.now();
  me.stop = async () => {
    if (!me.rec) return; me.rec = false; const duree = (Date.now() - t0) / 1000, mr = me.mr, info = `${piste.muted ? 'micro coupé par l\'iPad' : piste.readyState === 'live' ? 'micro ouvert' : 'micro fermé'}, son ${ac.state}, ${me.pcm.length} blocs, niveau ${(me.pic * 100).toFixed(1)}`, sr = ac.sampleRate;
    if (mr && mr.state !== 'inactive') await Promise.race([new Promise(r => { mr.onstop = r; try { mr.stop(); } catch (e) { r(); } }), sleep(2500)]);
    const annule = me.dead; fermer(); if (annule) return; let r = null, ko = 0;
    try { const x = new Blob(me.bits, { type: mr?.mimeType || '' }); ko = Math.round(x.size / 1024); if (x.size) { const d = await decoder(x); if (d.duration > duree * .6) r = await nettoyer(d); } } catch (e) { }
    if (!r && me.pcm.length) try { r = await nettoyer(assembler(me.pcm, sr)); } catch (e) { } me.pcm = me.bits = []; if (rc !== me) return; modalClose = null;
    if (!r) return modal(`<h1>Je n'ai rien entendu</h1><p>Parle plus près du micro et recommence.</p><p class="hint">Pour un adulte : ${esc(info)}, ${ko} Ko.</p><div class="acts"><button class="btn" data-a="fermer">Annuler</button><button class="btn hot" data-a="rec-refaire">${ic('micro')}Recommencer</button></div>`);
    me.r = r; modal(`<h1>Ta voix est enregistrée</h1><div class="acts"><button class="btn sun" data-a="rec-play">${ic('lire')}Écouter</button><button class="btn" data-a="rec-again">${ic('micro')}Recommencer</button><button class="btn go" data-a="rec-ok">${ic('ok')}Garder</button></div><button class="btn del" data-a="fermer">Jeter</button>`, false, () => { try { me.src?.stop(); } catch (e) { } });
  };
  piste.onended = () => me.stop();
  me.iv = setInterval(() => { const t = (Date.now() - t0) / 1000; if (ac.state !== 'running') ac.resume().catch(() => { }); if ($('#micb')) { $('#micb').style.width = Math.min(100, niv * 200) + '%'; $('#mict').textContent = Math.floor(t) + ' s' + (t > 3 && me.pic < .004 ? ' : je n\'entends rien pour le moment' : ''); } if (t > 60) me.stop(); }, 90);
}
async function jouerBuf(ab) { unlock(); const b = await AC.decodeAudioData(ab.slice(0)), n = AC.createBufferSource(); n.buffer = b; n.connect(AC.destination); n.start(); return n; }

/* ---------- Atelier ---------- */
let atParle = false;
const COUL = ['#c8492f', '#e2583e', '#e8883a', '#f0b84a', '#f6d25a', '#a3c768', '#5b9a62', '#2f8f87', '#1f8f8a', '#8fc4cf', '#3f7fae', '#35506e', '#3b3a68', '#7d62ab', '#c9b3dc', '#c9587f', '#f0a6a0', '#7d2f3a', '#8a5a3a', '#33242b', '#9a9aa2', '#f3dca6', '#fffaf0'], PEAU = ['#fbe3cc', '#f7cda6', '#eebb92', '#cf9468', '#b0744a', '#84523a', '#57352a'], CHEV = ['#33242b', '#5a3226', '#7b3f2a', '#8a4a2f', '#b5562f', '#d9793a', '#efc562', '#c9c2bd', '#fffaf0'];
const CATS = {
  modele: ['Modèle', () => `<p class="hint">Choisis un point de départ, puis change ce que tu veux.</p><div class="tiles">${Object.keys(PERSOS).map(k => tile('at-modele', k, persoCv(PERSOS[k]) + `<span>${PERSOS[k].genre}</span>`)).join('')}</div>`],
  style: ['Corps', () => opt('Style', 'style', { rond: 'Rond', cube: 'En cubes' }) + (AT.cfg.style === 'rond' ? opt('Forme de la tête', 'head', { rond: 'Ronde', oeuf: 'Haute', large: 'Large', carre: 'Carrée' }) : '') + opt('Taille', 'size', { .75: 'Petit', 1: 'Moyen', 1.2: 'Grand' }) + opt('Se déplace', 'move', { marche: 'À pied', fauteuil: 'En fauteuil', flotte: 'En flottant', vole: 'En volant' })],
  peau: ['Peau', () => sw('Couleur de peau ou de poil', 'skin', [...PEAU, ...COUL])],
  yeux: ['Yeux', () => opt('Forme', 'eyes', { grands: 'Ronds', colores: 'Colorés', points: 'Points', noirs: 'Noirs', boutons: 'Boutons', cyclope: 'Un seul', ecran: 'Écran' }, true) + sw('Couleur', 'eyeC', [...COUL, '#4b2e1e'])],
  bouche: ['Bouche', () => opt('Forme', 'mouth', { simple: 'Simple', museau: 'Museau', croc: 'Crocs', dents: 'Dents', grille: 'Robot' }, true)],
  cheveux: ['Cheveux', () => opt('Coiffure', 'hair', { aucun: 'Aucun', court: 'Courts', long: 'Longs', couettes: 'Couettes', boucles: 'Boucles', chignon: 'Chignon', crete: 'Crête' }, true) + sw('Couleur', 'hairC', [...CHEV, ...COUL])],
  habits: ['Habits', () => opt('Tenue', 'out', { tshirt: 'T-shirt', manteau: 'Manteau', robe: 'Robe', salopette: 'Salopette', aucun: 'Poils', robot: 'Robot', drap: 'Fantôme' }) + (['aucun', 'drap'].includes(AT.cfg.out) ? '' : sw('Couleur du haut', 'c1', COUL) + sw('Couleur du bas', 'c2', COUL) + sw('Chaussures', 'shoes', COUL)) + (AT.cfg.out === 'aucun' ? sw('Ventre', 'belly', [...COUL, '#ffe3bd']) : '')],
  oreilles: ['Oreilles', () => opt('Oreilles et cornes', 'ears', { aucune: 'Aucune', chat: 'Chat', chien: 'Chien', lapin: 'Lapin', ours: 'Ours', cornes: 'Cornes', antennes: 'Antennes', antenne: 'Robot' }, true) + opt('Queue', 'tail', { aucune: 'Aucune', longue: 'Longue', pompon: 'Pompon', dino: 'Dragon' })],
  acc: ['Accessoires', () => { const A = { lunettes: 'Lunettes', noeud: 'Nœud', fleur: 'Fleur', chapeau: 'Chapeau', casquette: 'Casquette', couronne: 'Couronne', casque: 'Casque', cape: 'Cape', echarpe: 'Écharpe', noeudpap: 'Nœud pap', ailes: 'Ailes', barbe: 'Barbe' }; return `<p class="hint">Tu peux en mettre plusieurs.</p><div class="tiles">${Object.keys(A).map(k => { const on = AT.cfg.acc.includes(k); return tile('at-acc', k, persoCv(Object.assign({}, AT.cfg, { acc: [k] })) + `<span>${A[k]}</span>`, on); }).join('')}</div>${sw('Couleur', 'accC', COUL)}`; }],
  voix: ['Voix', () => voixUI(AT.cfg.voice, 'at')],
};
const CATS_DESSIN = {
  dessin: ['Son dessin', () => `<div class="stack"><button class="btn w left grand" data-a="at-redessiner">${ic('crayon')}Retoucher le dessin</button><button class="btn w left grand" data-a="at-visage">${ic('visage')}Placer ses yeux et sa bouche</button><button class="btn w left grand" data-a="at-points">${ic('bouger')}Replacer les points du corps</button></div>` + opt('Se déplace', 'move', { marche: 'À pied', fauteuil: 'En roulant', flotte: 'En flottant', vole: 'En volant' }) + opt('Taille', 'size', { .75: 'Petit', 1: 'Moyen', 1.2: 'Grand' })],
  yeux: CATS.yeux, bouche: CATS.bouche, voix: CATS.voix,
}, cats = () => AT.cfg.dessin ? AT.cfg.dessin.visage ? CATS_DESSIN : { dessin: CATS_DESSIN.dessin, voix: CATS.voix } : CATS;
const opt = (t, k, o, z) => `<h3>${t}</h3><div class="tiles">${Object.keys(o).map(v => { const val = k === 'size' ? +v : v; return tile('at-opt', k + ':' + v, (k === 'size' ? '' : persoCv(Object.assign({}, AT.cfg, { [k]: val }), { zoom: z && !['chapeau'].some(a => AT.cfg.acc.includes(a)) && k !== 'ears' })) + `<span>${o[v]}</span>`, AT.cfg[k] === val); }).join('')}</div>`;
const sw = (t, k, l) => `<h3>${t}</h3><div class="sw">${[...new Set(l)].map((c, i) => `<button data-a="at-opt" data-v="${k}:${c}" class="${AT.cfg[k] === c ? 'on' : ''}" aria-pressed="${AT.cfg[k] === c}" style="background:${G(c)}" aria-label="${t}, couleur ${i + 1}"></button>`).join('')}</div>`;
function atelier(ch) { AT = ch; atBack = vue === 'at' || vue === 'de' ? atBack : vue; show('at'); renderAt(); }
let atKey = '';
function renderAt() { $('#anom').innerHTML = ic('crayon') + `<span>${esc(AT.cfg.name || 'Donne-lui un nom')}</span>`; const CT = cats(); if (!CT[atCat]) atCat = Object.keys(CT)[0]; $('#at [data-a="hasard"]').style.display = AT.cfg.dessin ? 'none' : ''; $('#acat').innerHTML = Object.keys(CT).map(k => `<button class="btn ${k === atCat ? 'on' : ''}" aria-pressed="${k === atCat}" data-a="at-cat" data-v="${k}">${CT[k][0]}</button>`).join(''); const y = $('#aval').scrollTop; $('#aval').innerHTML = CT[atCat][1](); flushCv(); $('#aval').scrollTop = atKey === atCat ? y : 0; atKey = atCat; }
const atSet = fn => { fn(AT.cfg); touch('chars', AT); renderAt(); };
function nomLibre(b, l) { let n = 1; while (l.includes(b + ' ' + n)) n++; return b + ' ' + n; }

/* ---------- Sauvegarde ---------- */
const refsDe = o => { const r = new Set(); for (const s of o.scenes || []) { if (s.bg.a) r.add(s.bg.a); s.items.forEach(i => i.ref.a && r.add(i.ref.a)); (s.bricks || s.lines || []).forEach(l => l.a && r.add(l.a)); } return r; };
const refsDessins = () => [...[...chars.values()].map(c => c.cfg.dessin), ...dessins.values()].flatMap(d => d ? [d.a, d.brut] : []).filter(Boolean);
const dessinValide = d => { if (!d || !okId(d.id) || !d.id.startsWith('d_') || !['objet', 'decor'].includes(d.sorte) || !okId(d.a)) return false; if (!okId(d.brut)) d.brut = d.a; d.name = String(d.name || '').slice(0, 40); d.updated = +d.updated || 0; return true; };
const b64 = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(new Blob([b])); });
async function sauvegarder() {
  modal('<h1>Je prépare ta sauvegarde...</h1>'); await flushSave(); const parts = [`{"format":"studio-dessin-anime","version":2,"date":${Date.now()},"films":${JSON.stringify([...films.values()])},"chars":${JSON.stringify([...chars.values(), ...dessins.values()])},"blobs":[`]; let n = 0; const all = new Set(); films.forEach(f => refsDe(f).forEach(x => all.add(x))); refsDessins().forEach(x => all.add(x));
  for (const id of all) { const b = await DB.get('blobs', id); if (b) parts.push((n++ ? ',' : '') + JSON.stringify({ id, type: b.type, data: await b64(b.buf) })); } parts.push(']}');
  proposer(new Blob(parts, { type: 'application/json' }), `dessins-animes-${new Date().toISOString().slice(0, 10)}.json`, 'Ta sauvegarde est prête', 'sauv', async () => { meta.lastBackup = Date.now(); meta.changes = 0; await DB.put('meta', 'm', clone(meta)); if (vue === 'ho') renderHome(); });
}
const okId = x => typeof x === 'string' && /^[\w-]{1,40}$/.test(x), HEX = /^#[0-9a-f]{6}$/i;
const FINI = (...l) => l.every(Number.isFinite), PROPRE = { aller: b => FINI(b.x, b.y) && (!b.path || Array.isArray(b.path) && b.path.every(p => Array.isArray(p) && FINI(p[0], p[1]))), act: b => !!ACTS[b.act], say: b => ['rec', 'synth', 'bulle'].includes(b.kind) && (b.kind !== 'synth' || !!b.v), expr: b => !!EXPR[b.v], hold: () => true, fx: () => true, ride: () => true, entre: () => true, sort: () => true, pop: () => true, size: b => FINI(b.v), cam: b => !!PLANS[b.plan], meteo: b => !!METEOS[b.v], defile: () => true, attend: b => FINI(b.s) };
function filmValide(f) { // vérifie un film venu du stockage ou d'une sauvegarde, et remet à jour ceux de la première version
  if (!f || !okId(f.id) || !Array.isArray(f.scenes) || !f.scenes.length) return false; f.title = String(f.title || 'Film').slice(0, 60); if (!MUSIQUES[f.music]) f.music = 'aucune'; f.updated = +f.updated || 0;
  if (!f.scenes.every(s => s && okId(s.id) && s.bg && typeof s.bg.k === 'string' && Array.isArray(s.items) && s.items.every(i => okId(i.uid) && i.ref && FINI(i.x, i.y, i.s)))) return false;
  if (f.v !== 2) { if (!f.scenes.every(s => Array.isArray(s.lines) && s.lines.every(l => okId(l.id)))) return false; try { moderniser(f); } catch (e) { console.error(e); return false; } }
  for (const s of f.scenes) { if (!METEOS[s.meteo]) s.meteo = 'beau'; s.bricks = (Array.isArray(s.bricks) ? s.bricks : []).filter(b => b && okId(b.id) && Object.hasOwn(PROPRE, b.k) && PROPRE[b.k](b) && (!b.uid || itemIn(s, b.uid)) && (b.uid || ['say', 'cam', 'meteo', 'defile', 'attend'].includes(b.k))); if (s.bricks[0]) s.bricks[0].avec = false; const ids = new Set(s.bricks.map(b => b.id)); for (const b of s.bricks) if (b.emo && !Object.hasOwn(EMO, b.emo)) delete b.emo; s.sons = (Array.isArray(s.sons) ? s.sons : []).filter(x => x && okId(x.id) && (x.k === 'amb' ? Object.hasOwn(AMB, x.v) : x.k === 'sfx' && Object.hasOwn(BRUITS, x.v) && BRUITS[x.v][1])).slice(0, 100); for (const x of s.sons) if (!ids.has(x.at)) x.at = null; } return true;
}
function persoValide(c) { if (!c || !okId(c.id) || !c.cfg) return false; const g = c.cfg; for (const k in BASE) if (typeof g[k] !== typeof BASE[k]) g[k] = clone(BASE[k]); for (const k of ['skin', 'c1', 'c2', 'shoes', 'eyeC', 'hairC', 'accC']) if (!HEX.test(g[k])) g[k] = BASE[k]; if (g.belly && !HEX.test(g.belly)) g.belly = ''; if (!Array.isArray(g.acc)) g.acc = []; g.name = String(g.name || '').slice(0, 40); if (g.dessin) { const d = g.dessin; if (!okId(d.a) || !(d.w > 0 && d.h > 0) || !d.pts || Object.keys(POINTS).some(k => !Array.isArray(d.pts[k]) || !FINI(d.pts[k][0], d.pts[k][1]))) return false; if (!okId(d.brut)) d.brut = d.a; d.vs = clamp(+d.vs || 1, .4, 2.5); d.ty = clamp(+d.ty || 1, .3, 3.5); d.tb = clamp(+d.tb || 1, .3, 3.5); if (d.face && Object.keys(FACE).some(k => !Array.isArray(d.face[k]) || !FINI(d.face[k][0], d.face[k][1]))) delete d.face; } g.size = clamp(+g.size || 1, .5, 1.5); if (!g.voice || !VOIX[g.voice.v]) g.voice = { v: 'femme', pitch: 1, rate: 1 }; c.updated = +c.updated || 0; return true; }
async function restaurer(file) {
  modal('<h1>Je lis la sauvegarde...</h1>'); let n = 0, m = 0;
  try {
    const d = JSON.parse(await file.text()); if (d.format !== 'studio-dessin-anime' || !Array.isArray(d.films) || !Array.isArray(d.chars)) throw 0;
    for (const b of d.blobs || []) if (okId(b.id) && /^(image\/(png|jpeg)|audio\/wav)$/.test(b.type)) { const s = atob(b.data), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); await DB.put('blobs', b.id, { id: b.id, type: b.type, buf: u.buffer }); imgs.delete(b.id); sons.delete(b.id); }
    for (const c of d.chars) if (dessinValide(c)) { const o = dessins.get(c.id); if (!o || o.updated < c.updated) { dessins.set(c.id, c); await DB.put('chars', c.id, c); m++; } } else if (persoValide(c)) { const o = chars.get(c.id); if (!o || o.updated < c.updated) { chars.set(c.id, c); await DB.put('chars', c.id, c); m++; } }
    for (const f of d.films) if (filmValide(f)) { const o = films.get(f.id); if (!o || o.updated < f.updated) { films.set(f.id, f); await DB.put('films', f.id, f); n++; } }
    closeModal(); ho = 'films'; renderHome(); repeindre(); toast(n + m ? `C'est fait : ${n} film${n > 1 ? 's' : ''} et ${m} personnage${m > 1 ? 's' : ''} remis.` : 'Tout était déjà là, rien à remettre.', 5000);
  } catch (e) { closeModal(); toast("Ce fichier n'est pas une sauvegarde de Studio Dessin Animé.", 5000); }
}

/* ---------- Toutes les actions des boutons ---------- */
const mod = (fn, all) => { check(); fn(); edited(all); renderSide(); };
function placeLibre() { const l = S().items.map(i => i.x); let best = 340, bd = -1; for (const x of [340, 920, 630, 180, 1090, 480, 780]) { const d = Math.min(...l.map(y => Math.abs(y - x)), 400); if (d > bd + 1) { bd = d; best = x; } } return best; }
const fourni = id => id.startsWith('p_'), idCh = r => r.k === 'p' ? 'p_' + r.id : r.id, nomPlusTard = new Set();
function fiche(id) { let c = chars.get(id); if (!c && fourni(id) && PERSOS[id.slice(2)]) { c = { id, updated: 0, cfg: clone(PERSOS[id.slice(2)]) }; chars.set(id, c); } return c; } // un personnage fourni devient modifiable dès qu'on y touche
function ajouter(ref, y, s, more = {}) {
  if (S().items.length >= 40) return toast('Il y a déjà beaucoup de monde dans cette scène !'); const p = !!cfgOf(ref), x = more.x ?? placeLibre(); finChemin(false); avecNext = false; anim = null;
  mod(() => { const it = newItem(ref, x, y, s, { flip: p && x > 640, ...more }); S().items.push(it); sel = it.uid; br = null; pan = null; cat = null; itab = p || !bfin() ? 'briques' : 'depart'; if (itab === 'depart') bi = 0; }); 
  if (p && !cfgOf(ref).name && !nomPlusTard.has(idCh(ref))) { nomPlusTard.add(idCh(ref)); A.nommer({ v: idCh(ref) }); }
}
let fimgFor = 'bg';
const depart = fn => { mod(() => { fn(SEL()); if (bfin()) { bi = 0; itab = 'depart'; } }); };
const phrase = u => { const l = [...S().bricks].reverse().find(b => b.k === 'say' && b.kind !== 'rec' && (b.uid || null) === (u || null)); return l && l.kind; };
let premier = false; const fondDe = v => v.startsWith('d:') ? { k: 'img', a: dessins.get(v.slice(2)).a } : { k: v };
const choisirLieu = t => modal(`<h1>${t}</h1><div class="tiles deco">${[...dessins.values()].filter(d => !d.del && d.sorte === 'decor').map(d => tile('nv-decor', 'd:' + d.id, imageCv(d.a, 1) + `<span>${esc(d.name || 'Mon décor')}</span>`)).join('')}${decorTiles('nv-decor')}</div><div class="acts"><button class="btn" data-a="fermer">Annuler</button></div>`, true);
function creerFilm(bg) { const f = { id: uid(), v: 2, title: nomLibre('Mon film', [...films.values()].map(f => f.title)), created: Date.now(), updated: Date.now(), music: 'joyeuse', subs: false, voix: {}, scenes: [newScene('prairie')] }; f.scenes[0].bg = bg; films.set(f.id, f); touch('films', f); ouvrir(f); }
const A = {
  options: d => { const K = d.k, o = { films, chars, dessins, fourni: chars }[K].get(d.v), n = K === 'films' ? o.title : o.cfg ? o.cfg.name : o.name; modal(`<h1>${esc(n || 'Sans nom')}</h1><div class="stack">${K === 'films' ? '' : `<button class="btn w left" data-a="${K === 'dessins' ? 'nommerdessin' : 'nommer'}" data-v="${esc(d.v)}">${ic('crayon')}Changer son nom</button>`}${K === 'fourni' ? `<button class="btn w left del" data-a="remettre" data-v="${esc(d.v)}">${ic('restaurer')}Remettre comme au début</button>` : `${K === 'dessins' ? '' : `<button class="btn w left" data-a="${K === 'films' ? 'copierfilm' : 'copierperso'}" data-v="${esc(d.v)}">${ic('copier')}Copier</button>`}<button class="btn w left del" data-a="${{ films: 'jeterfilm', chars: 'jeterperso', dessins: 'jeterdessin' }[K]}" data-v="${esc(d.v)}">${ic('poubelle')}Mettre à la corbeille</button>`}</div><div class="acts"><button class="btn" data-a="fermer">Annuler</button></div>`); },
  nommerdessin: async d => { const o = dessins.get(d.v), t = await demanderTexte('Son nom', o.name); if (t) { o.name = t.slice(0, 40); touch('chars', o); } renderHome(); }, jeterdessin: d => { const o = dessins.get(d.v); o.del = Date.now(); touch('chars', o); closeModal(); renderHome(); toast('Dessin mis à la corbeille. Il reste dans tes films.'); },
  'dessin-choix': choixDessin, 'de-ouvrir': d => { closeModal(); finChemin(false); sel = null; br = null; pan = null; dessiner(d.v); }, redessiner: d => { const o = dessins.get(d.v); dessiner(o.sorte, 'ho', o); }, 'at-redessiner': () => dessiner('perso', atBack, AT), 'at-visage': () => A['at-points'](0, 0, 'visage'), 'at-points': (d, b, v) => { DE = { vue2: v, sorte: 'perso', retour: atBack, ref: AT, undo: [], d: clone(AT.cfg.dessin), cv: toile(1, 1), direct: true }; show('de'); ecranPoints(); },
  'de-outil': d => { DE.outil = d.v; renderDe(); }, 'de-forme': d => { DE.forme = d.v; renderDe(); }, 'de-ep': d => { DE.ep = +d.v; renderDe(); }, 'de-col': d => { DE.col = d.v; if (DE.outil === 'gomme') DE.outil = 'pinceau'; renderDe(); }, 'de-miroir': () => { DE.mir = !DE.mir; renderDe(); },
  'de-annuler': () => { const u = DE.undo.pop(); if (!u) return; const c = DE.cv.getContext('2d'); c.save(); c.globalCompositeOperation = 'copy'; c.drawImage(u[0], 0, 0); c.restore(); DE.photo = u[1]; DE.vide = u[2]; peindreDe(); }, 'de-photo': () => { fimgFor = 'dessin'; $('#fimg').click(); }, 'de-tol': d => { DE.tol = clamp(DE.tol * (d.v > 0 ? 1.35 : 1 / 1.35), .25, 4); poserPhoto(); apDetour(); },
  'de-fini': finirDe, 'de-quitter': async () => { if (!DE.vide && DE.undo.length && !await demander('Quitter sans garder ?', 'Ce que tu viens de dessiner sera perdu.', 'Quitter')) return; quitterDe(); }, 'de-redessiner': () => { if (DE.direct) return quitterDe(); DE.pt = false; renderDe(); }, 'pt-fini': finirPoints, 'pt-vue': d => { DE.vue2 = d.v; ecranPoints(); }, 'pt-visage': d => { DE.d.visage = d.v === '1'; ecranPoints(); }, 'pt-taille': d => { DE.d[d.k] = clamp((DE.d[d.k] || 1) * (d.v > 0 ? 1.12 : 1 / 1.12), .3, 3.5); },
  'pt-pousse': d => { const D = DE.d, p = faceDe(D)[DE.choix], m = kFace(D) / uDess(D) * 1.5, v = { g: [-m, 0], d: [m, 0], h: [0, -m], b: [0, m] }[d.v]; bougerPt(DE.choix, p[0] + v[0] / D.w, p[1] + v[1] / D.h); },
  'add-d': d => ajouter({ k: 'i', a: dessins.get(d.v).a }, SOL, 1),
  fermer: closeModal, 'ask-oui': () => askOK?.(true), 'ask-non': () => askOK?.(false),
  ho: d => { ho = d.v; renderHome(); $('#hobody').scrollTop = 0; },
  accueil: () => { finChemin(false); flushSave(); taire(); taireEd(); F = null; sel = null; br = null; anim = null; show('ho'); },
  nouveaufilm: () => { premier = true; choisirLieu('Où commence ton histoire ?'); },
  ouvrir: d => ouvrir(films.get(d.v)),
  copierfilm: d => { closeModal(); const f = clone(films.get(d.v)); f.id = uid(); f.title = (f.title + ' (copie)').slice(0, 60); films.set(f.id, f); touch('films', f); renderHome(); },
  jeterfilm: d => { closeModal(); const f = films.get(d.v); f.del = Date.now(); touch('films', f); renderHome(); toast('Film mis à la corbeille. Tu peux le reprendre.'); },
  jeterperso: d => { closeModal(); const c = chars.get(d.v); c.del = Date.now(); touch('chars', c); renderHome(); toast('Personnage mis à la corbeille. Il reste dans tes films.'); },
  copierperso: d => { closeModal(); const c = clone(chars.get(d.v)); c.id = uid(); if (c.cfg.name) c.cfg.name = (c.cfg.name + ' 2').slice(0, 40); chars.set(c.id, c); touch('chars', c); renderHome(); },
  reprendre: d => { const o = (d.k === 'f' ? films : d.k === 'd' ? dessins : chars).get(d.v); delete o.del; touch(d.k === 'f' ? 'films' : 'chars', o); renderHome(); toast("C'est remis à sa place."); },
  vider: async () => { if (!await demander('Effacer pour toujours ?', 'Les films de la corbeille seront perdus.', 'Effacer')) return; for (const f of [...films.values()]) if (f.del) { films.delete(f.id); dirty.delete('films:' + f.id); await DB.del('films', f.id); } renderHome(); },
  sauvegarder, restaurer: () => $('#fsav').click(),
  livrer: async () => { const p = pret; let ok = false; if (navigator.canShare?.({ files: [p.file] }) && (navigator.maxTouchPoints > 1)) { try { await navigator.share({ files: [p.file] }); ok = true; } catch (e) { if (e.name === 'AbortError') return; } } if (!ok) { const a = document.createElement('a'); a.href = p.url; a.download = p.nom; document.body.append(a); a.click(); a.remove(); } p.done?.(); closeModal(); toast("C'est enregistré."); },
  renommer: async () => { const t = await demanderTexte('Le titre du film', F.title); if (t) mod(() => F.title = t); },
  annuler: () => { if (!undo.length) return; finChemin(false); anim = null; const f = JSON.parse(undo.pop()), n = F.scenes[si]?.bricks.length; films.set(f.id, f); F = f; si = Math.min(si, F.scenes.length - 1); if (!SEL()) sel = null; if (!BR()) { br = null; bi = bi === 0 && n === bfin() ? 0 : bfin(); } else bi = S().bricks.indexOf(BR()) + 1; edited(true); renderSide(); },
  regarder: () => { finChemin(false); br = null; sel = null; pan = null; renderSide(); lire(); }, voirscene: () => { finChemin(false); lire({ from: si, only: true }); }, stop: arreter, 'lc-pause': () => pauseLecture(), 'lc-av': () => allerVers(-1), 'lc-ap': () => allerVers(1),
  dici: () => { const L = S().bricks, i = L.indexOf(BR()); if (i < 0) return; finChemin(false); lire({ from: si, debut: gDebut(L, i) }); },
  video: () => { br = sel = pan = null; renderSide(); const syn = F.scenes.some(s => s.bricks.some(l => l.kind === 'synth')); modal(`<h1>Créer une vidéo</h1><p>Le film se joue une fois pendant que la vidéo se fabrique. Ne ferme pas la page.</p>${syn ? "<p><b>Ton film utilise les voix de l'iPad.</b> Elles ne peuvent pas entrer dans la vidéo : elles seront remplacées par des bulles. Pour garder ces voix, choisis « Filmer l'écran ».</p>" : ''}<div class="acts"><button class="btn go" data-a="exporter">${ic('film')}Créer la vidéo</button><button class="btn sun" data-a="filmer">${ic('camera')}Filmer l'écran</button></div><button class="btn" data-a="fermer">Annuler</button>`); },
  exporter, filmer: () => modal(`<h1>Filmer l'écran de l'iPad</h1><p>1. Ouvre le centre de contrôle : glisse depuis le coin en haut à droite.</p><p>2. Touche le bouton rond d'enregistrement de l'écran, puis reviens ici.</p><p>3. Touche « Lancer le film ». Il commence après 3, 2, 1.</p><p>4. À la fin, touche le voyant rouge en haut de l'écran. La vidéo est dans Photos.</p><p class="hint">Si le bouton n'est pas là, un parent peut l'ajouter dans Réglages, Centre de contrôle.</p><div class="acts"><button class="btn" data-a="fermer">Annuler</button><button class="btn go" data-a="filmer-go">${ic('lire')}Lancer le film</button></div>`),
  'filmer-go': () => { closeModal(); sel = null; lire({ compte: true, discret: true }); },
  scene: d => { if (Date.now() - sdBlock > 400) { if (+d.i !== si) sel = null; goScene(+d.i); } },
  nouvellescene: () => { if (F.scenes.length >= 80) return toast('Ton film a déjà 80 scènes. Commence un nouveau film !'); premier = false; choisirLieu('Où se passe la suite ?'); },
  'nv-decor': d => { closeModal(); if (premier) { premier = false; return creerFilm(fondDe(d.v)); } suiteAilleurs(fondDe(d.v)); }, 'nv-photo': d => { closeModal(); A.photo(d); },
  tab: d => { finChemin(false); anim = null; tab = d.v; pan = 'tab'; sel = null; br = null; if (bi) bi = gFin(S().bricks, bi - 1); renderSide(); }, itab: d => { itab = d.v; cat = null; bi = itab === 'depart' ? 0 : bi || bfin(); renderSide(); },
  'pan-fin': () => { finChemin(false); sel = null; br = null; pan = null; cat = null; avecNext = false; itab = 'briques'; if (bi === 0) bi = bfin(); renderSide(); },
  'pan-retour': () => { if (pan) { pan = 'qui'; return renderSide(); } if (cat) cat = null; else { itab = 'briques'; bi = bfin(); } renderSide(); }, famille: d => { cat = d.v; renderSide(); $('#side .pbody').scrollTop = 0; },
  dock: d => { dock = d.v; if (dock !== 'hist' && (br || pan)) { br = null; pan = null; sel = null; } renderTiroir(); renderSide(); }, menu: () => { finChemin(false); modal(`<h1>Mon film</h1>${menuFilm()}`); },
  qui: d => { finChemin(false); anim = null; sel = d.v; br = null; pan = null; cat = null; if (bi === 0) bi = bfin(); itab = 'briques'; renderSide(); },
  depart: () => { finChemin(false); anim = null; avecNext = false; bi = 0; br = null; pan = null; cat = null; itab = 'depart'; renderSide(); toast('Ici, tu places tout le monde pour le début de la scène.'); },
  brique: d => { if (Date.now() - sdBlock > 400) ouvrirBrique(d.v); },
  plusbrique: () => { if (!S().items.length) { dock = 'persos'; renderTiroir(); return toast("Glisse d'abord un personnage sur la scène."); } finChemin(false); anim = null; avecNext = false; neuf = true; br = null; sel = null; cat = null; pan = 'qui'; bi = bfin(); itab = 'briques'; renderSide(); },
  suite: () => { finChemin(false); anim = null; avecNext = false; neuf = true; const q = quiDe(BR()); br = null; cat = null; itab = 'briques'; if (q && estPerso(q)) sel = q.uid; else { sel = null; pan = 'qui'; } renderSide(); },
  'avec-oui': () => { finChemin(false); anim = null; avecNext = neuf = true; br = null; sel = null; cat = null; pan = 'qui'; itab = 'briques'; renderSide(); }, 'avec-non': () => { avecNext = false; renderSide(); },
  rejouer: () => rejouer(),
  /* ajouter des briques */
  'b-aller': d => { const it = SEL(), q = etatApres(S(), bi).m.get(it.uid); let dir = q.flip ? -1 : 1; if (dir > 0 && q.x > 1130 || dir < 0 && q.x < 150) dir = -dir; poser({ k: 'aller', uid: it.uid, x: clamp(q.x + dir * (d.v === 'court' ? 480 : 320), 90, W - 90), y: q.y, v: d.v, path: null }); toast(`Glisse ${leNom(it)} là où il doit arriver.`); },
  'b-act': d => poser({ k: 'act', uid: sel, act: d.v }), 'b-expr': d => poser({ k: 'expr', uid: sel, v: d.v }), 'b-hold': d => poser({ k: 'hold', uid: sel, v: d.v }), 'b-fx': d => poser({ k: 'fx', uid: sel, v: d.v }), 'b-ride': d => poser({ k: 'ride', uid: sel, v: d.v }),
  'b-pop': d => poser({ k: 'pop', uid: sel, v: +d.v }), 'b-size': d => poser({ k: 'size', uid: sel, v: +d.v }), 'b-entre': d => poser({ k: 'entre', uid: sel, cote: d.v, v: 'marche' }), 'b-sort': d => poser({ k: 'sort', uid: sel, cote: d.v, v: 'marche' }),
  'b-cam': d => poser({ k: 'cam', plan: d.v, uid: ['gros', 'moyen'].includes(d.v) ? sel : null }), 'b-zoom': d => poser({ k: 'cam', plan: 'gros', uid: d.v }), 'b-meteo': d => { sel = null; poser({ k: 'meteo', v: d.v }); }, 'b-defile': d => { const q = sel && etatApres(S(), bi).m.get(sel); sel = null; poser({ k: 'defile', v: d.v, dir: q?.flip ? -1 : 1 }); }, 'b-attend': () => { sel = null; poser({ k: 'attend', s: 2 }); },
  /* régler la brique ouverte */
  'r-v': d => changer(b => b.v = d.v), 'r-cote': d => changer(b => b.cote = d.v), 'r-act': d => changer(b => b.act = d.v), 'r-val': d => changer(b => b.v = d.v || null), 'r-pop': d => changer(b => b.v = +d.v), 'r-size': d => changer(b => b.v = +d.v), 'r-s': d => changer(b => b.s = +d.v), 'r-def': d => changer(b => b.v = d.v), 'r-dir': d => changer(b => b.dir = +d.v),
  'r-plan': d => changer(b => { b.plan = d.v; b.uid = ['gros', 'moyen'].includes(d.v) ? b.uid || gens(S())[0]?.uid || S().items[0]?.uid : null; }), 'r-qui': d => changer(b => { b.uid = d.v; }), 'r-net': d => changer(b => b.net = d.v === '1'), 'r-avec': d => changer(b => { b.avec = d.v === '1'; bi = gFin(S().bricks, S().bricks.indexOf(b)); }),
  'br-g': () => decaler(-1), 'br-d': () => decaler(1), 'br-copie': () => { const b = clone(BR()); delete b.id; avecNext = false; poser(b); }, 'br-del': () => { mod(() => { const l = S().bricks, i = l.indexOf(BR()); recaler([br]); if (!l[i].avec && l[i + 1]) l[i + 1].avec = false; l.splice(i, 1); if (l[0]) l[0].avec = false; anim = null; bi = i ? gFin(l, i - 1) : 0; br = null; itab = 'briques'; if (bi === 0) bi = bfin(); }); toast('Brique enlevée. « Annuler » la fait revenir.'); },
  repond: d => { avecNext = false; sel = d.v; cat = null; br = null; A.dire({ v: phrase(d.v) || BR()?.kind || 'synth' }); }, 'b-dire': () => { dl = clone(BR()); dlgDire(); }, 're-enreg': () => enregistrer(sel, br),
  decor: d => { mod(() => S().bg = fondDe(d.v)); renderTiroir(); if (S().bricks.some(b => b.k === 'defile') && !defilable(S().bg)) toast('Ce décor est une pièce fermée : il ne défilera pas.', 4500); }, meteo0: d => mod(() => { S().meteo = d.v; if (S().bricks.some(b => b.k === 'meteo')) bi = 0; }),
  photo: d => { fimgFor = d.v; $('#fimg').click(); },
  'add-p': d => ajouter({ k: 'p', id: d.v }, SOL, 1.2), 'add-c': d => ajouter({ k: 'c', id: d.v }, SOL, 1.2),
  'add-o': d => ajouter({ k: 'o', id: d.v }, CIEL.includes(d.v) ? 260 : SOL - 10, 1.15),
  titre: async () => { const t = await demanderTexte('Écris le titre', '', 'La grande aventure'); if (t) ajouter({ k: 't', text: t, color: '#ffc93c' }, 330, 1, { x: 640 }); },
  'titre-edit': async () => { const it = SEL(), t = await demanderTexte('Écris le titre', it.ref.text); if (t) mod(() => SEL().ref.text = t); }, tcol: d => mod(() => SEL().ref.color = d.v),
  enlever: () => { const n = nomDe(SEL()); mod(() => { const s = S(); s.items = s.items.filter(i => i.uid !== sel); for (const i of s.items) if (i.ride === 'avec:' + sel) i.ride = null; const part = b => b.uid === sel || b.v === 'avec:' + sel; recaler(s.bricks.filter(part).map(b => b.id)); s.bricks = s.bricks.filter(b => !part(b)); if (s.bricks[0]) s.bricks[0].avec = false; bi = bfin(); br = null; sel = null; }); toast(`${n} est enlevé, avec ses briques. « Annuler » le fait revenir.`); },
  flip: () => depart(i => i.flip = !i.flip), 'd-expr': d => depart(i => i.expr = d.v), 'd-hold': d => depart(i => i.hold = d.v || null), 'd-fx': d => depart(i => i.fx = d.v || null), 'd-ride': d => depart(i => { for (const o of S().items) if (o.ride === 'avec:' + i.uid && !(VEHIC[d.v]?.places.length > 1)) o.ride = null; i.ride = d.v || null; }),
  devant: () => mod(() => { const l = S().items, i = SEL(); l.splice(l.indexOf(i), 1); l.push(i); }), derriere: () => mod(() => { const l = S().items, i = SEL(); l.splice(l.indexOf(i), 1); l.unshift(i); }),
  chemin: () => { const b = BR(), q = etatApres(S(), S().bricks.indexOf(b)).m.get(b.uid); anim = null; chem = { uid: b.uid, sx: q.x, sy: q.y, raw: [], pts: [] }; $('#scene').classList.add('path'); }, 'ch-effacer': () => { chem.raw = []; chem.pts = []; }, 'ch-annuler': () => finChemin(false), 'ch-ok': () => { if (chem.pts.length < 3) return toast("Trace d'abord un chemin sur la scène."); finChemin(true); renderSide(); }, 'ch-suppr': () => changer(b => b.path = null),
  'sc-g': () => mod(() => { const l = F.scenes; [l[si - 1], l[si]] = [l[si], l[si - 1]]; si--; }, true), 'sc-d': () => mod(() => { const l = F.scenes; [l[si + 1], l[si]] = [l[si], l[si + 1]]; si++; }, true),
  'sc-copie': () => mod(() => { const s = clone(S()); s.id = uid(); for (const b of s.bricks) { const v = b.id; b.id = uid(); for (const x of s.sons || []) if (x.at === v) x.at = b.id; } F.scenes.splice(++si, 0, s); }, true),
  'sc-del': async () => { if (F.scenes.length > 1 && await demander('Enlever cette scène ?', `La scène ${si + 1} va disparaître du film.`, 'Enlever')) mod(() => { F.scenes.splice(si, 1); si = Math.max(0, si - 1); sel = null; br = null; bi = bfin(); }, true); },
  trans: d => mod(() => S().trans = d.v), subs: d => mod(() => F.subs = d.v === '1'),
  musique: d => { mod(() => F.music = d.v); unlock(); audioMode('playback'); essaiM?.stop(); clearInterval(essaiT); if (!AC) return; const m = essaiM = new Musique(d.v, [AC.destination]), t0 = Date.now(); essaiT = setInterval(() => { if (Date.now() - t0 > 4500 || lect) { clearInterval(essaiT); m.stop(); } else m.tick(); }, 100); },
  dire: d => { const u = sel && itemIn(S(), sel) ? sel : null; dl = { id: null, k: 'say', uid: u, kind: d.v, text: '', v: voixDe(u) }; dlgDire(); $('#dltxt').focus(); },
  'dl-voix': d => { dl.text = $('#dltxt').value; regleVoix(dl.v, 'voix', d.v); dlgDire(); essaiVoix(dl); }, 'dl-pitch': d => { dl.text = $('#dltxt').value; regleVoix(dl.v, 'pitch', d.v); dlgDire(); essaiVoix(dl); }, 'dl-rate': d => { dl.text = $('#dltxt').value; regleVoix(dl.v, 'rate', d.v); dlgDire(); essaiVoix(dl); },
  'dl-emo': d => { dl.text = $('#dltxt').value; dl.emo = d.v; dlgDire(); if (dl.kind === 'synth') essaiVoix(dl); }, 'dl-regle': () => { dl.text = $('#dltxt').value; dl.regle = 1; dlgDire(); }, 'r-emo': d => changer(b => b.emo = d.v),
  son: d => { finChemin(false); finSon(); unlock(true); audioMode('playback'); const l = S().bricks, i = l.findIndex(b => b.id === d.v); ds = { ids: i < 0 ? null : l.slice(gDebut(l, i), gFin(l, i)).map(b => b.id) }; dlgSon(); }, plusson: () => { const l = S().bricks; A.son({ v: BR()?.id || (bi ? l[bi - 1]?.id : '') || '' }); },
  'son-amb': d => { const D = ds, av = sonsEn(S(), D.ids).find(s => s.k === 'amb'), non = av?.v === d.v; mod(() => { const s = S(); s.sons = (s.sons || []).filter(x => x !== av); if (!non) s.sons.push({ id: uid(), k: 'amb', v: d.v, at: D.ids?.[0] || null }); }); D.m?.stop(); D.m = null; clearInterval(D.t); if (!non && AC) { const m = D.m = new Ambiance([AC.destination]), t0 = Date.now(); m.choisir(d.v); D.t = setInterval(() => { const t = (Date.now() - t0) / 1000; if (t > 7 || lect) { clearInterval(D.t); m.stop(); if (D.m === m) D.m = null; } else m.tick('beau', t); }, 60); } dlgSon(); },
  'son-fx': d => { const D = ds, av = sonsEn(S(), D.ids).find(s => s.k === 'sfx' && s.v === d.v); if (!av && (S().sons || []).length >= 80) return toast('Il y a déjà beaucoup de sons dans cette scène.'); mod(() => { const s = S(); s.sons = (s.sons || []).filter(x => x !== av); if (!av) s.sons.push({ id: uid(), k: 'sfx', v: d.v, at: D.ids?.[0] || null }); }); if (!av && AC) { D.b?.stop(); D.b = new Bruiteur([AC.destination]); D.b.joue(d.v); } dlgSon(); },
  bruits: d => mod(() => F.bruits = d.v === '1'),
  'dl-ecouter': () => { dl.text = $('#dltxt').value; essaiVoix(dl); },
  'dl-ok': () => { const t = $('#dltxt').value.trim(); if (!t) return toast("Écris d'abord quelque chose."); dl.text = t; delete dl.regle; closeModal(); if (dl.kind === 'synth') { const it = dl.uid && itemIn(S(), dl.uid); (F.voix ||= {})[it ? it.ref.k + (it.ref.id || it.ref.a || '') : 'narrateur'] = clone(dl.v); } const b = dl.id && S().bricks.find(x => x.id === dl.id); if (b) { br = b.id; changer(b => Object.assign(b, dl)); } else { const o = clone(dl); delete o.id; poser(o); } },
  enreg: d => { modalClose = null; enregistrer(sel || null); }, 'rec-refaire': () => { const { u, b } = rc; modalClose = null; enregistrer(u, b); }, 'rec-stop': () => rc?.stop?.(), 'rec-play': async () => { try { rc.src?.stop(); } catch (e) { } rc.src = await jouerBuf(rc.r.buf); }, 'rec-again': () => { const { u, b } = rc; closeModal(); enregistrer(u, b); },
  'rec-ok': async () => { const r = rc; closeModal(); const a = await saveBlob(r.r.buf, 'audio/wav'); if (r.b && S().bricks.some(x => x.id === r.b)) { br = r.b; changer(b => { b.a = a; b.dur = r.r.dur; }, true); } else poser({ k: 'say', uid: r.u, kind: 'rec', a, dur: r.r.dur, text: '' }, true); toast('Ta voix est dans la scène.'); },
  creerperso: () => { const c = { id: uid(), updated: 0, cfg: clone(PERSOS.lili) }; chars.set(c.id, c); touch('chars', c); atCat = 'modele'; atelier(c); }, modifperso: d => { const c = fiche(d.v); if (!c) return; atCat = 'style'; atelier(c); },
  nommer: async d => { const f = chars.get(d.v)?.cfg || PERSOS[d.v.slice(2)], t = await demanderTexte('Comment s\'appelle-t-il ?', f.name, 'Écris son nom', f.name ? 'Annuler' : 'Plus tard'); if (!t) return; const c = fiche(d.v); c.cfg.name = t.slice(0, 40); touch('chars', c); if (vue === 'ho') renderHome(); else if (vue === 'ed') { renderSide(); renderTiroir(); } },
  remettre: async d => { if (!await demander('Le remettre comme au début ?', 'Son nom et tous ses changements seront effacés, dans tes films aussi.', 'Remettre')) return; chars.delete(d.v); dirty.delete('chars:' + d.v); await DB.del('chars', d.v); renderHome(); },
  'at-cat': d => { atCat = d.v; renderAt(); }, 'at-modele': d => { atSet(c => { const n = c.name; for (const k in c) delete c[k]; Object.assign(c, clone(PERSOS[d.v]), { name: n }); }); toast('Bon départ ! Change maintenant ses yeux, ses habits...'); },
  'at-opt': d => { const i = d.v.indexOf(':'), k = d.v.slice(0, i), v = d.v.slice(i + 1); atSet(c => c[k] = k === 'size' ? +v : v); },
  'at-acc': d => atSet(c => { const has = c.acc.includes(d.v), tete = ['chapeau', 'casquette', 'couronne', 'casque']; c.acc = has ? c.acc.filter(a => a !== d.v) : [...c.acc.filter(a => !(tete.includes(d.v) && tete.includes(a))), d.v]; }),
  'at-voix': () => { unlock(true); audioMode('playback'); atParle = true; if (!parler(AT.cfg.name ? `Bonjour, je m'appelle ${AT.cfg.name} !` : 'Bonjour ! Et moi, comment je m\'appelle ?', AT.cfg.voice, { end: () => atParle = false })) { atParle = false; voixMuette(); } },
  'at-pitch': d => { atSet(c => regleVoix(c.voice, 'pitch', d.v)); A['at-voix'](); }, 'at-rate': d => { atSet(c => regleVoix(c.voice, 'rate', d.v)); A['at-voix'](); },
  'at-nom': async () => { const t = await demanderTexte('Comment s\'appelle-t-il ?', AT.cfg.name, 'Écris son nom'); if (t) atSet(c => c.name = t.slice(0, 40)); },
  hasard: () => atSet(c => { const r = l => l[Math.floor(Math.random() * l.length)]; Object.assign(c, { style: r(['rond', 'rond', 'cube']), head: r(['rond', 'oeuf', 'large', 'carre']), skin: r([...PEAU, ...COUL.slice(0, 14)]), belly: r(COUL), out: r(['tshirt', 'robe', 'salopette', 'aucun', 'manteau']), c1: r(COUL), c2: r(COUL), eyes: r(['grands', 'colores', 'points', 'noirs', 'boutons', 'cyclope']), eyeC: r(COUL.slice(0, 15)), mouth: r(['simple', 'simple', 'museau', 'croc', 'dents']), hair: r(['aucun', 'court', 'long', 'couettes', 'boucles', 'chignon', 'crete']), hairC: r([...CHEV, ...COUL]), ears: r(['aucune', 'aucune', 'chat', 'chien', 'lapin', 'ours', 'cornes', 'antennes']), tail: r(['aucune', 'aucune', 'longue', 'pompon', 'dino']), acc: [r(['lunettes', 'noeud', 'fleur', 'chapeau', 'casquette', 'couronne', 'casque', 'cape', 'echarpe', 'ailes'])], accC: r(COUL) }); }),
  'at-fini': () => { flushSave(); const b = atBack; AT = null; bgCache.clear(); if (b === 'ed' && F) { show('ed'); } else { ho = 'persos'; show('ho'); } },
  annexe: d => { closeModal(); ho = d.v; renderHome(); $('#hobody').scrollTop = 0; },
  reglages: () => modal(`<h1>Réglages</h1><div class="pair" style="margin:0"><button class="btn" data-a="annexe" data-v="sauver">${ic('sauver')}Sauvegarde</button><button class="btn" data-a="annexe" data-v="corbeille">${ic('poubelle')}Corbeille</button></div><h2>Niveau</h2>${seg('pf-niveau', [['debutant', 'Débutant'], ['avance', 'Avancé']], prefs.niveau)}<p class="hint">Avancé ajoute les chemins au doigt, la caméra qui saute d'un coup et les transitions.</p><h2>Les voix</h2><button class="btn w left" data-a="voix-test">${ic('voix')}Tester les voix</button><h2>Taille des boutons</h2>${seg('pf-taille', [['normal', 'Normale'], ['grand', 'Grande'], ['geant', 'Très grande']], prefs.taille)}<h2>Déplacer au doigt sur la scène</h2>${seg('pf-glisser', [['oui', 'Oui'], ['non', 'Non, flèches seulement']], prefs.glisser)}<h2>Pas des flèches</h2>${seg('pf-pas', [['15', 'Petit'], ['40', 'Moyen'], ['80', 'Grand']], String(prefs.pas))}<h2>Ignorer les doubles appuis involontaires</h2>${seg('pf-repet', [['0', 'Non'], ['300', 'Un peu'], ['800', 'Beaucoup']], String(prefs.repet))}<button class="btn go" data-a="fermer">${ic('ok')}C'est bon</button>`, false, () => { if (vue === 'ho') renderHome(); }),
  'voix-test': () => {
    const dit = (t, ok) => { const e = $('#vt'); if (e) { e.innerHTML = t; e.className = 'note' + (ok ? ' bien' : ''); } }, conseil = `<p><b>La voix ne démarre pas.</b></p><p>1. Ouvrez la page dans Safari avec son adresse https, pas dans l'aperçu d'une autre appli.<br>2. Désactivez le mode silencieux et montez le volume.<br>3. Réglages, Accessibilité, Contenu énoncé, Voix, Français : téléchargez une voix.</p>`;
    unlock(true); audioMode('playback'); let parti = false; const u = parler('Bonjour ! Si tu entends cette phrase, les voix marchent.', { v: 'femme', pitch: 1, rate: 1 }, { start: () => { parti = true; dit(`<p>La voix parle. Si vous n'entendez rien, montez le volume et désactivez le mode silencieux.</p>`, true); }, end: ok => { if (!ok && !parti) dit(conseil); } });
    const n = voixFr().length; modal(`<h1>Tester les voix</h1><div class="note" id="vt">${u ? '<p>Je demande à l\'appareil de parler...</p>' : conseil}</div><p>Voix françaises trouvées : <b>${n}</b>${n ? '<br><span class="hint">' + esc(voixFr().slice(0, 8).map(v => v.name).join(', ')) + '</span>' : ''}</p><div class="acts"><button class="btn sun" data-a="voix-test">${ic('voix')}Refaire le test</button><button class="btn go" data-a="fermer">Fermer</button></div>`, false, taire); setTimeout(() => { if (!parti && u) dit(conseil); }, 3500);
  },
  aide: () => modal(`<h1>Comment faire un dessin animé ?</h1><p><b>1. Glisse un personnage</b> du bas jusque sur la scène. Tu peux aussi le dessiner toi-même.</p><p><b>2. Touche-le</b>, puis choisis ce qu'il fait : bouger, parler, changer de visage... Chaque action devient une brique.</p><p><b>3. « Ensuite »</b> ajoute la brique suivante. <b>« En même temps »</b> fait jouer deux briques ensemble.</p><p><b>4. L'onglet « Histoire »</b> montre toutes les briques. Touche une brique pour la changer, garde le doigt dessus pour la déplacer.</p><p><b>5. La ligne de son</b> est juste au-dessus des briques : touche une case pour ajouter une ambiance ou un bruit.</p><p><b>6. L'histoire continue ailleurs ?</b> Touche le + en haut, à côté des petites images. Puis « Regarder » pour voir ton film.</p><h2>Pour les parents</h2><p>Dans Safari : bouton Partager, puis « Sur l'écran d'accueil ». Ouvrez toujours l'appli par cette icône : c'est là que les films sont gardés. Faites une sauvegarde de temps en temps, dans Réglages.</p><p>Les voix ne parlent pas ? Touchez Réglages, puis « Tester les voix ».</p><p>Pour de plus belles voix : Réglages de l'iPad, Accessibilité, Contenu énoncé, Voix, Français, puis télécharger une voix « améliorée ».</p><button class="btn go" data-a="fermer">J'ai compris</button>`, true),
};
function decaler(n) { mod(() => { const L = S().bricks, b = BR(), i = L.indexOf(b), a = gDebut(L, i), z = gFin(L, i), g = L.splice(a, z - a); let j = a; if (n < 0 && a) j = gDebut(L, a - 1); if (n > 0 && a < L.length) j = gFin(L, a); L.splice(j, 0, ...g); bi = j + g.length; anim = null; }); }
function suiteAilleurs(bg) { // nouvelle scène : mêmes personnages, tels qu'ils étaient à la fin de la précédente
  finChemin(false); check(); const v = etatApres(S(), bfin()), s = newScene('prairie'); s.bg = bg; for (const i of S().items) { const q = v.m.get(i.uid); if (!cfgOf(i.ref) || !q.vis) continue; s.items.push(Object.assign(clone(i), { x: clamp(q.x, 90, W - 90), y: clamp(q.y, 300, 700), s: q.s, flip: q.flip, expr: q.expr, hold: q.hold, ride: q.ride, fx: q.fx })); }
  for (const i of s.items) if (i.ride?.startsWith('avec:') && !s.items.some(o => 'avec:' + o.uid === i.ride)) i.ride = null;
  F.scenes.splice(si + 1, 0, s); si++; bi = 0; br = null; sel = null; anim = null; pan = null; cat = null; itab = 'briques'; dock = 'persos'; avecNext = false; edited(true); renderTiroir(); renderSide(); $$('#thumbs .th')[si]?.scrollIntoView({ inline: 'nearest' }); toast(s.items.length ? 'Tes personnages sont venus avec toi. Place-les, puis ajoute des briques.' : 'Ajoute des personnages dans ce décor.', 4500);
}
let essaiM = null, essaiT = 0;
const atVoixPresel = d => { atSet(c => regleVoix(c.voice, 'voix', d.v)); A['at-voix'](); };
for (const k of ['niveau', 'taille', 'glisser', 'pas', 'repet']) A['pf-' + k] = d => { prefs[k] = ['pas', 'repet'].includes(k) ? +d.v : d.v; savePrefs(); applyPrefs(); A.reglages(); };
function essaiVoix(x) { unlock(true); audioMode('playback'); const n = voixVues; const E = EMO[x.emo], u = x.uid && itemIn(S(), x.uid), av = E?.avant && u && AC ? E.dur : 0; taire(); if (av) { taireEd(); brEd = new Bruiteur([AC.destination]); brEd.joue(E.avant, 0, .9, timbre(cfgOf(u.ref))); } const go = () => parler(x.text || 'Bonjour, voici ma voix !', x.v, {}, x.emo); if (!synthe()) voixMuette(); else if (av) setTimeout(() => dl === x && $('#dltxt') && go(), av * 1000); else go();
  if (synthe()) setTimeout(() => { if (voixVues === n && dl === x && $('#dltxt')) voixMuette(); }, 2600 + av * 1000); }
function applyPrefs() { document.body.className = document.body.className.replace(/t-\w+/g, '') + ' t-' + prefs.taille; fit(); }
function ouvrir(f) { F = f; si = 0; bi = bfin(); br = null; sel = null; anim = null; undo = []; pan = null; cat = null; itab = 'briques'; dock = f.scenes[0].bricks.length ? 'hist' : 'persos'; avecNext = false; show('ed'); }
let lastTap = [null, 0];
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-a]'); if (!b || b.disabled) return; const d = b.dataset, key = d.a + (d.v || '') + (d.i || ''), rep = /-(pitch|rate)$|annuler$|rejouer|^lc-a/.test(d.a) ? 0 : prefs.repet;
  if (d.drop && Date.now() - tdBlock < 400) return; if (rep && lastTap[0] === key && Date.now() - lastTap[1] < rep) return; lastTap = [key, Date.now()];
  if (d.a === 'at-voix' && d.v) return atVoixPresel(d); if (lect && d.a !== 'stop' && !d.a.startsWith('lc-')) return; const mf = $('#menufilm') && ['musique', 'subs', 'bruits', 'trans', 'sc-g', 'sc-d', 'sc-copie'].includes(d.a), r = A[d.a]?.(d, b); if (mf) A.menu(); if (r?.catch) r.catch(x => { console.error(x); toast('Oups, ça n\'a pas marché. Réessaie.'); });
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'fimg' && t.files[0]) { const f = t.files[0]; t.value = ''; try { if (fimgFor === 'dessin') return await photoDe(f); const id = await importImage(f, fimgFor !== 'item' ? 1920 : 900, fimgFor === 'item'); if (fimgFor === 'nv') suiteAilleurs({ k: 'img', a: id }); else if (fimgFor === 'bg') { mod(() => S().bg = { k: 'img', a: id }); renderTiroir(); } else ajouter({ k: 'i', a: id }, SOL, 1.2); } catch (x) { toast("Cette image n'a pas pu être ouverte."); } }
  if (t.id === 'fsav' && t.files[0]) { const f = t.files[0]; t.value = ''; restaurer(f); }
  if (t.dataset.c === 'dl-uri') { dl.text = $('#dltxt').value; regleVoix(dl.v, 'uri', t.value); essaiVoix(dl); } if (t.dataset.c === 'at-uri') { regleVoix(AT.cfg.voice, 'uri', t.value); touch('chars', AT); A['at-voix'](); }
});
document.addEventListener('keydown', e => {
  const inTxt = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName); if (lect?.plan && document.body.classList.contains('barre')) { const f = { ' ': () => pauseLecture(), ArrowLeft: () => allerVers(-1), ArrowRight: () => allerVers(1) }[e.key]; if (f) { e.preventDefault(); return f(); } } if (e.key === 'Escape') { if (lect) return arreter(); if ($('#modal').classList.contains('show') && !rc?.rec) return closeModal(); }
  if (e.key === 'Enter' && e.target.id === 'asktxt') return askOK?.(true); if (inTxt || vue !== 'ed' || lect || $('#modal').classList.contains('show')) return;
  if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); return A.annuler(); } const k = { ArrowLeft: 'g', ArrowRight: 'd', ArrowUp: 'h', ArrowDown: 'b' }[e.key]; if (k && viseFleches()) { e.preventDefault(); if (!e.repeat) check(); bouge(k); edited(); }
  if ((e.key === 'Delete' || e.key === 'Backspace') && (BR() || SEL())) { e.preventDefault(); BR() ? A['br-del']() : A.enlever(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.h) { e.preventDefault(); check(); bouge(e.target.dataset.h); edited(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && lect) arreter(); });

/* ---------- Film d'exemple ---------- */
function exemple() {
  const P = id => ({ k: 'p', id }), it = (id, x, m) => newItem(P(id), x, 640, 1.25, m), B = (k, o) => Object.assign({ id: uid(), k }, o), syn = (i, text) => B('say', { uid: i ? i.uid : null, kind: 'synth', text, v: i ? clone(PERSOS[i.ref.id].voice) : { v: 'femme', pitch: 1, rate: 1 } });
  const s1 = newScene('cirque'), tt = newItem({ k: 't', text: 'Le robot perdu', color: '#ffc93c' }, 640, 300, 1.1), r = it('robot', 380, { expr: 'content' }), z = it('zoe', 960, { flip: true }); s1.items = [tt, z, r];
  s1.bricks = [B('entre', { uid: r.uid, cote: 'g', v: 'marche' }), B('pop', { uid: tt.uid, v: 0 }), B('aller', { uid: r.uid, x: 600, y: 640, v: 'court', path: null }), B('act', { uid: r.uid, act: 'tomber' }), B('expr', { uid: r.uid, v: 'triste' }), B('cam', { plan: 'gros', uid: r.uid }), syn(r, 'Aïe ! Je suis perdu...'), B('cam', { plan: 'large', uid: null }), B('act', { uid: r.uid, act: 'relever' }), B('cam', { plan: 'groupe', uid: null }), syn(z, 'Bonjour ! Tu veux être mon ami ?'), B('expr', { uid: r.uid, v: 'amoureux' }), syn(r, 'Oh oui !'), B('act', { uid: z.uid, act: 'danser' }), B('act', { uid: r.uid, act: 'danser', avec: true })];
  const s2 = newScene('route'), z2 = it('zoe', 640, { ride: 'voiture', expr: 'rire' }), r2 = it('robot', 460, { ride: 'avec:' + z2.uid }); s2.items = [r2, z2];
  s2.bricks = [B('defile', { v: 'court', dir: 1 }), syn(null, 'Et ils partirent en voyage.'), B('meteo', { v: 'pluie' }), B('fx', { uid: z2.uid, v: 'coeurs' }), syn(z2, 'Même sous la pluie, on est bien ensemble !'), B('attend', { s: 1 })];
  return { id: uid(), v: 2, title: 'Exemple : le robot perdu', created: Date.now(), updated: Date.now(), music: 'cirque', subs: false, voix: {}, scenes: [s1, s2] };
}
(async () => {
  applyPrefs(); await DB.open();
  try { for (const f of await DB.all('films')) if (filmValide(f)) films.set(f.id, f); for (const c of await DB.all('chars')) if (dessinValide(c)) dessins.set(c.id, c); else if (persoValide(c)) chars.set(c.id, c); const m = await DB.get('meta', 'm'); if (m) Object.assign(meta, m); else { const f = exemple(); films.set(f.id, f); await DB.put('films', f.id, f); await DB.put('meta', 'm', clone(meta)); } } catch (e) { console.error(e); }
  show('ho'); requestAnimationFrame(loop);
  try { const used = new Set(); films.forEach(f => refsDe(f).forEach(x => used.add(x))); refsDessins().forEach(x => used.add(x)); for (const k of await DB.keys('blobs')) if (!used.has(k)) await DB.del('blobs', k); } catch (e) { } repeindre();
  if ('serviceWorker' in navigator && location.protocol === 'https:' && window.PWA) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
