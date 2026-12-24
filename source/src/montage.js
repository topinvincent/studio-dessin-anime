/* ===== Montage auto : place les plans de caméra, les temps de respiration et les transitions. Facultatif, et tout s'enlève. ===== */
const EMO_FORTE = ['cri', 'peur', 'pleure', 'triste', 'colere', 'surprise', 'rage', 'tendre', 'kawaii', 'hypno', 'gene', 'degoute'], EXPR_FORTE = ['surpris', 'peur', 'pleure', 'triste', 'fache', 'rage', 'amoureux', 'explose', 'gele', 'kawaii', 'fontaine', 'machoire'], BOUGE = ['aller', 'entre', 'sort', 'ride', 'defile'];
const aMontage = f => f.scenes.some(s => s.transAv != null || s.lumAuto || s.bricks.some(b => b.auto));
function enleverMontage(f) {
  for (const s of f.scenes) { const L = s.bricks; s.bricks = L.filter((b, i) => { if (!b.auto) return true; for (const x of s.sons || []) if (x.at === b.id) x.at = L.slice(i + 1).find(q => !q.auto)?.id || null; if (!b.avec && L[i + 1]?.avec && !L[i + 1].auto) L[i + 1].avec = false; return false; }); if (s.bricks[0]) s.bricks[0].avec = false; if (s.transAv != null) { s.trans = s.transAv; delete s.transAv; } }
  for (const s of f.scenes) if (s.lumAuto) { if (s.lum === s.lumAuto) delete s.lum; delete s.lumAuto; } if (f.cineAuto) { delete f.cineAuto; f.cine = 0; }
  if (f.musicAuto) { if (f.music === f.musicAuto) f.music = 'aucune'; delete f.musicAuto; }
}
function montageAuto(f) {
  enleverMontage(f); const bilan = { plans: 0, zooms: 0, pauses: 0, trans: 0, scenes: 0, lums: 0 };
  let plein = false;
  f.scenes.forEach((s, n) => {
    /* ---- transitions : même endroit = coupe nette, autre endroit = volet, changement d'heure ou émotion = fondu ---- */
    if (n && (s.trans || 'auto') === 'auto') { const p = f.scenes[n - 1], fin = etatApres(p, p.bricks.length), nuit = nuitEn(fin) !== nuitEn(etat0(s)), triste = p.bricks.slice(-3).some(b => ['pleure', 'triste', 'tendre', 'peur'].includes(b.emo)); s.transAv = s.trans || 'auto'; s.trans = bgKey(p) === bgKey(s) && !nuit ? 'coupe' : nuit || triste ? 'fondu' : 'volet'; bilan.trans++; }
    const ton = { doux: 0, vif: 0, noir: 0, drole: 0 }; for (const b of s.bricks) { if (['pleure', 'triste', 'tendre'].includes(b.emo) || ['triste', 'pleure', 'amoureux'].includes(b.v)) ton.doux++; if (['colere', 'cri', 'rage'].includes(b.emo) || b.v === 'court') ton.vif++; if (b.emo === 'peur' || b.v === 'peur') ton.noir++; if (['rigole', 'moqueur'].includes(b.emo) || b.act === 'danser') ton.drole++; }
    /* la lumière suit le ton de la scène */
    const l = ton.noir && ton.noir >= ton.doux ? 'drame' : ton.doux ? 'soir' : !nuitEn(etat0(s)) && s.bricks.length > 2 && !DEDANS.includes(s.bg.k) && n === f.scenes.length - 1 ? 'soir' : null; if (l && !s.lum && !s.bricks.some(b => b.k === 'lum')) { s.lum = s.lumAuto = l; bilan.lums++; }
    if (!s.bricks.length || s.bricks.some(b => b.k === 'cam')) return; // l'enfant a déjà choisi ses plans : on n'y touche pas
    const G = []; for (const b of s.bricks) b.avec && G.length ? G[G.length - 1].push(b) : G.push([b]);
    const S = etat0(s), out = []; let plan = 'large', qui = null, suite = 0, reaction = false, ajouts = 0; const nb = o => Object.assign({ id: uid(), auto: 1, avec: false }, o), place = () => s.bricks.length + ajouts < 146 || !(plein = true), vu = u => S.m.get(u)?.vis && !!cfgOf(itemIn(s, u)?.ref || {}), gensVus = () => s.items.filter(i => vu(i.uid));
    /* net : on coupe avant ; sinon la caméra glisse pendant l'action */
    const cadre = (g, p, u, net) => { if (plan === p && (qui || null) === (u || null) || !place()) return g; plan = p; qui = u || null; ajouts++; bilan[net ? 'plans' : 'zooms']++; const c = nb({ k: 'cam', plan: p, uid: u || null, net: !!net }); if (net) { out.push([c]); return g; } g[0].avec = true; return [c, ...g]; };
    const souffle = d => { if (!place()) return; ajouts++; bilan.pauses++; out.push([nb({ k: 'attend', s: d })]); };
    if (G[0][0].k === 'say') souffle(1); // d'abord, on voit où l'on est
    G.forEach((g0, i) => {
      let g = g0; const dit = g.filter(b => b.k === 'say'), d = dit[0], suivant = G[i + 1], bouge = g.some(b => BOUGE.includes(b.k)), act = g.find(b => b.k === 'act'), ex = g.find(b => b.k === 'expr' && EXPR_FORTE.includes(b.v)), l = gensVus();
      if (bouge || g.some(b => ['meteo', 'pop', 'size'].includes(b.k))) { g = cadre(g, 'large', null, false); suite = 0; }
      else if (dit.length > 1) g = cadre(g, l.length > 1 ? 'groupe' : 'large', null, true);
      else if (d && !d.uid) g = cadre(g, 'large', null, false);
      else if (d && vu(d.uid)) { const fort = EMO_FORTE.includes(d.emo); if (d.uid !== qui) suite++; if (fort) g = cadre(g, 'gros', d.uid, qui !== d.uid && plan !== 'large'); else if (l.length > 1 && suite && suite % 4 === 0) { suite = 0; g = cadre(g, 'groupe', null, true); } else if (!(['gros', 'moyen', 'epaule'].includes(plan) && qui === d.uid)) g = cadre(g, l.length > 1 && !S.m.get(d.uid).ride && suite % 2 === 0 ? 'epaule' : 'moyen', d.uid, plan !== 'large' && qui !== d.uid); }
      else if (ex && vu(ex.uid)) g = cadre(g, 'gros', ex.uid, plan !== 'large');
      else if (act && vu(act.uid)) g = l.length > 1 ? cadre(g, 'groupe', null, false) : cadre(g, 'large', null, false);
      out.push(g); g0.forEach(b => appliquer(S, b));
      /* après une réplique forte, on montre celui qui écoute */
      if (d && d.uid && !reaction && EMO_FORTE.includes(d.emo) && vu(d.uid) && !(suivant && suivant.some(b => b.k === 'say'))) { const o = gensVus().filter(x => x.uid !== d.uid && !S.m.get(x.uid).ride)[0]; if (o && place()) { reaction = true; cadre([], 'gros', o.uid, true); souffle(1); } }
    });
    if (plan !== 'large' && place()) { ajouts++; bilan.zooms++; out.push([nb({ k: 'cam', plan: 'large', uid: null, net: false })]); } // on finit en s'éloignant
    s.bricks = out.flat(); s.bricks[0].avec = false; bilan.scenes++;
  });
  if (!f.cine) { f.cine = f.cineAuto = 1; bilan.cine = 1; } // la musique, elle, reste au choix
  bilan.plein = plein; return bilan;
}
