// Hardness: 3D maps of hard problems and the reductions between them, in three
// tabs: NP-hardness (rooted at SAT), PSPACE-hardness (rooted at TQBF), and
// fine-grained hardness inside P (rooted at SETH, 3SUM, APSP and other
// hypotheses). Data comes from js/data.js (window.HARDNESS), js/data_pspace.js
// (window.HARDNESS_PSPACE), js/data_p.js (window.HARDNESS_P) and js/checks.js
// (window.HARDNESS_CHECKS, written by tools/verify_reductions.py).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';

const DATASETS = { np: window.HARDNESS, pspace: window.HARDNESS_PSPACE, p: window.HARDNESS_P };
const TABS = {
  np: { tagline: 'How NP-hardness spreads out from SAT.', short: 'NP', hard: 'Why it is NP-hard' },
  pspace: { tagline: 'How PSPACE-hardness spreads out from TQBF.', short: 'PSPACE', hard: 'Why it is PSPACE-hard' },
  p: { tagline: 'How hardness spreads inside P, from SETH, 3SUM and APSP.', short: 'P', hard: 'Why it is believed hard' },
};
const CHECKS = (window.HARDNESS_CHECKS && window.HARDNESS_CHECKS.checks) || {};
const REFS = Object.assign({}, ...Object.values(DATASETS).filter(Boolean).map(d => d.refs));

const SHORT = {
  cook1971: 'Cook 1971', levin1973: 'Levin 1973', karp1972: 'Karp 1972', gj1979: 'Garey & Johnson 1979',
  gjs1976: 'Garey, Johnson & Stockmeyer 1976', gj1975: 'Garey & Johnson 1975', gjt1976: 'Garey, Johnson & Tarjan 1976',
  stockmeyer1973: 'Stockmeyer 1973', schaefer1978: 'Schaefer 1978', lichtenstein1982: 'Lichtenstein 1982',
  lovasz1973: 'Lovász 1973', holyer1981: 'Holyer 1981', holyer1981b: 'Holyer 1981 (edge partitions)',
  cioaba: 'Cioabă (notes on Holyer)', colbourn1984: 'Colbourn 1984', yato2003: 'Yato & Seta 2003',
  hoexum2020: 'Hoexum 2020', maier1978: 'Maier 1978', kaye2000: 'Kaye 2000', ssv2011: 'Scott, Stege & van Rooij 2011',
  dhl2003: 'Demaine, Hohenberger & Liben-Nowell 2003', barahona1982: 'Barahona 1982', chaitin1981: 'Chaitin et al. 1981',
  bdr2007: 'Bouchez, Darte & Rastello 2007', tseitin1968: 'Tseitin 1968', papadimitriou1994: 'Papadimitriou 1994',
  clrs: 'CLRS', sipser: 'Sipser', kt: 'Kleinberg & Tardos', demaine6890: 'Demaine, MIT 6.890', wiki_domset: 'Wikipedia',
  sm1973: 'Stockmeyer & Meyer 1973', savitch1970: 'Savitch 1970', kuroda1964: 'Kuroda 1964', kozen1977: 'Kozen 1977', bylander1994: 'Bylander 1994',
  gkmp2009: 'Gopalan, Kolaitis, Maneva & Papadimitriou 2009', schwerdtfeger2013: 'Schwerdtfeger 2013',
  ito2011: 'Ito et al. 2011', bc2009: 'Bonsma & Cereceda 2009', ls1980: 'Lichtenstein & Sipser 1980',
  schaefer1978g: 'Schaefer 1978', chandran2022: 'Chandran S. V. et al. 2022', et1976: 'Even & Tarjan 1976',
  reisch1981: 'Reisch 1981', fgjsy1978: 'Fraenkel et al. 1978', robson1984: 'Robson 1984', ik1994: 'Iwata & Kasai 1994',
  hd2005: 'Hearn & Demaine 2005', hd2009: 'Hearn & Demaine 2009', dh_survey: 'Demaine & Hearn (survey)',
  fb2002: 'Flake & Baum 2002', bcdhhsz2021: 'Brunner et al. 2021', culberson1998: 'Culberson 1998',
  hss1984: 'Hopcroft, Schwartz & Sharir 1984', viglietta2014: 'Viglietta 2014', adgv2015: 'Aloupis et al. 2015',
  dvw2016: 'Demaine, Viglietta & Williams 2016',
  vw_icm2018: 'Vassilevska Williams 2018 (survey)', av2026: 'Alman & Vassilevska Williams 2026',
  ip2001: 'Impagliazzo & Paturi 2001', ipz2001: 'Impagliazzo, Paturi & Zane 2001', ppsz2005: 'Paturi et al. 2005',
  cgimps2016: 'Carmosino et al. 2016', williams2005: 'Williams 2005', awy2015: 'Abboud, Williams & Yu 2015',
  cw2016: 'Chan & Williams 2016', wy2014: 'Williams & Yu 2014', avww2016: 'Abboud, Vassilevska Williams & Wang 2016',
  rv2013: 'Roditty & Vassilevska Williams 2013', cllrstv2014: 'Chechik et al. 2014', brsvw2018: 'Backurs et al. 2018',
  wf1974: 'Wagner & Fischer 1974', mp1980: 'Masek & Paterson 1980', bi2015: 'Backurs & Indyk 2015',
  bk2015: 'Bringmann & Künnemann 2015', abv2015: 'Abboud, Backurs & Vassilevska Williams 2015', an2020: 'Andoni & Nosatzki 2020',
  ahvww2016: 'Abboud et al. 2016', gs2018: 'Gold & Sharir 2018', ag1995: 'Alt & Godau 1995', bringmann2014: 'Bringmann 2014',
  bbmm2017: 'Buchin et al. 2017', thompson1968: 'Thompson 1968', bi2016: 'Backurs & Indyk 2016',
  bgl2017: 'Bringmann, Grønlund & Larsen 2017', sw1981: 'Smith & Waterman 1981',
  avww2014: 'Abboud, Vassilevska Williams & Weimann 2014', bringmann2017: 'Bringmann 2017', kx2017: 'Koiliaris & Xu 2017',
  abhs2022: 'Abboud, Bringmann, Hermelin & Shabtay 2019', avwy2015: 'Abboud, Vassilevska Williams & Yu 2015',
  fredman1975: 'Fredman 1975', hs1977: 'Hunt & Szymanski 1977', ad1999: 'Aldous & Diaconis 1999',
  go1995: 'Gajentaan & Overmars 1995', bdp2005: 'Baran, Demaine & Pătraşcu 2005', chan2018: 'Chan 2018',
  klm2019: 'Kane, Lovett & Moran 2019', patrascu2010: 'Pătraşcu 2010', kpp2016: 'Kopelowitz, Pettie & Porat 2016',
  ch2020: 'Chan & He 2020', vww2013: 'Vassilevska Williams & Williams 2013', gp2014: 'Grønlund & Pettie 2014',
  eos1986: "Edelsbrunner, O'Rourke & Seidel 1986", bhp2001: 'Barequet & Har-Peled 2001', bpvz2014: 'Björklund et al. 2014',
  vww2018: 'Vassilevska Williams & Williams 2010', williams2014: 'Williams 2014', fredman1976: 'Fredman 1976',
  seidel1995: 'Seidel 1995', fm1971: 'Fischer & Meyer 1971', munro1971: 'Munro 1971', furman1970: 'Furman 1970',
  rvw2011: 'Roditty & Vassilevska Williams 2011', agvw2015: 'Abboud, Grandoni & Vassilevska Williams 2015',
  brandes2001: 'Brandes 2001', lvww2018: 'Lincoln, Vassilevska Williams & Williams 2018', bdt2016: 'Backurs, Dikkala & Tzamos 2016',
  tt1998: 'Tamaki & Tokuyama 1998', dmrw2009: 'Demaine et al. 2009', bgmw2018: 'Bringmann et al. 2018', cmww2019: 'Cygan et al. 2017',
  kps2017: 'Künnemann, Paturi & Schneider 2017', bcdeh2006: 'Bremner et al. 2006', bis2017: 'Backurs, Indyk & Schmidt 2017',
  lrc2014: 'Laber, Bardales Roncalla & Cicalese 2014', adv2025: 'Alman et al. 2025', afklm2024: 'Abboud et al. 2024',
  np1985: 'Nešetřil & Poljak 1985', abv2015c: 'Abboud, Backurs & Vassilevska Williams 2015', hkns2015: 'Henzinger et al. 2015',
  lw2017: 'Larsen & Williams 2017', avw2014: 'Abboud & Vassilevska Williams 2014', ir1978: 'Itai & Rodeh 1978',
  valiant1975: 'Valiant 1975', lee2002: 'Lee 2002', bgsvw2016: 'Bringmann et al. 2016', chang2016: 'Chang 2016',
  benor1983: 'Ben-Or 1983', ps1985: 'Preparata & Shamos 1985', ht2002: 'Han & Thorup 2002', graham1972: 'Graham 1972',
  yao1981: 'Yao 1981', ks1986: 'Kirkpatrick & Seidel 1986', sh1975: 'Shamos & Hoey 1975', rabin1976: 'Rabin 1976',
  km1995: 'Khuller & Matias 1995', fortune1987: 'Fortune 1987', brown1979: 'Brown 1979', es1986: 'Edelsbrunner & Seidel 1986',
  ph1977: 'Preparata & Hong 1977', aw2015: 'Alman & Williams 2015', acw2016: 'Alman, Chan & Williams 2016',
  arw2017: 'Abboud, Rubinstein & Williams 2017', rubinstein2018: 'Rubinstein 2018', cw2019: 'Chen & Williams 2019',
  cglrr2019: 'Chen, Goldwasser, Lyu, Rothblum & Rubinstein 2019', ab2017: 'Abboud & Backurs 2017', aw2009: 'Aaronson & Wigderson 2009',
  cdgks2018: 'Chakraborty et al. 2018', grs2020: 'Goldenberg, Rubinstein & Saha 2020', gorbachev2026: 'Gorbachev 2026',
  mtw2026: 'Mader, Tavasoli & Wang 2026', dkk2026: 'Das, Kipouridis & Kociumaka 2026', ckw2023: 'Cassis, Kociumaka & Wellnitz 2023',
  dghks2023: 'Das et al. 2023', lv1988: 'Landau & Vishkin 1988', bos2019: 'Buchin, Ophelders & Speckmann 2019',
  chz2025: 'Cheng, Huang & Zhang 2025', lw2026: 'Liu & Wang 2026', vdho2026: 'van der Horst & Ophelders 2026',
};

// --------------------------------------------------------------- per-graph state
// One context per tab; switchTab() copies a context into these variables, so the
// rest of the code always works on the graph that is showing.
let tab, categories, nodes, edges, CAT_ORDER, ROOT, ROOTS, isRoot, byId, edgeById, outE, inE, parentEdge, papers, together, VIEWS, VIEW, STATUS;
let implied, impliedById, pos, nodeObj, edgeObj, edgeLines, nodeMeshes, impliedAll, ambient, hot, sphere, center, group;
const CTX = {};
function snapshot() {
  return { tab, categories, nodes, edges, CAT_ORDER, ROOT, ROOTS, isRoot, byId, edgeById, outE, inE, parentEdge, papers, together, VIEWS, VIEW, STATUS,
    implied, impliedById, pos, nodeObj, edgeObj, edgeLines, nodeMeshes, impliedAll, ambient, hot, sphere, center, group };
}
function restore(c) {
  ({ tab, categories, nodes, edges, CAT_ORDER, ROOT, ROOTS, isRoot, byId, edgeById, outE, inE, parentEdge, papers, together, VIEWS, VIEW, STATUS,
    implied, impliedById, pos, nodeObj, edgeObj, edgeLines, nodeMeshes, impliedAll, ambient, hot, sphere, center, group } = c);
}

// ------------------------------------------------------------------ graph
function prepareGraph(key, data) {
  tab = key;
  ({ categories, nodes, edges } = data);
  papers = data.papers || [];
  together = data.together || '';
  CAT_ORDER = Object.keys(categories);
  byId = new Map(nodes.map(n => [n.id, n]));
  for (const e of edges) e.id = `${e.from}>${e.to}`;
  edgeById = new Map(edges.map(e => [e.id, e]));
  outE = new Map(nodes.map(n => [n.id, []]));
  inE = new Map(nodes.map(n => [n.id, []]));
  parentEdge = new Map();
  for (const e of edges) {
    if (!byId.has(e.from) || !byId.has(e.to)) { console.error(key, 'edge with unknown endpoint', e.id); continue; }
    outE.get(e.from).push(e);
    inE.get(e.to).push(e);
    if (e.primary) {
      if (parentEdge.has(e.to)) console.warn(key, 'two canonical edges into', e.to);
      parentEdge.set(e.to, e);
    }
  }
  // Roots: problems with no canonical reduction into them (the hypotheses on the
  // P map). A node marked `near` has none either, but is laid out beside the
  // problem it names instead of being treated as a root.
  ROOTS = nodes.filter(n => !parentEdge.has(n.id) && !n.near).map(n => n.id);
  if (!ROOTS.length) console.error(key, 'no root');
  ROOT = ROOTS[0];
  const rootSet = new Set(ROOTS);
  isRoot = id => rootSet.has(id);
  const byPrimary = (a, b) => (b.primary ? 1 : 0) - (a.primary ? 1 : 0);
  for (const list of outE.values()) list.sort(byPrimary);
  for (const list of inE.values()) list.sort(byPrimary);

  const reach = new Map(nodes.map(n => [n.id, bfs(n.id)]));
  implied = [];
  impliedById = new Map();
  for (const n of nodes) {
    const prev = reach.get(n.id);
    for (const v of prev.keys()) {
      if (v === n.id || edgeById.has(`${n.id}>${v}`)) continue;
      const imp = { from: n.id, to: v, id: `${n.id}~${v}`, path: pathFrom(prev, v) };
      implied.push(imp);
      impliedById.set(imp.id, imp);
    }
  }
  for (const e of edges) {                     // direct edges that a longer path also gives
    const p = pathFrom(bfs(e.from, e), e.to);
    if (p.length >= 2) e.alsoPath = p;
  }
  // One view per 2026 paper, plus one for all of them together.
  VIEWS = new Map();
  for (const p of papers) VIEWS.set(p.key, statuses(p.key, [p]));
  if (papers.length > 1) VIEWS.set('all', statuses('all', papers));
  VIEW = VIEWS.get(nowKey()) || null;
  STATUS = VIEW ? VIEW.st : new Map();
  layout();
}

// What the 2026 papers did to each problem, read off the arrows: a problem with
// a path of reductions into something a paper solves gets a faster algorithm (a
// refuted hypothesis, if it is one); a problem whose hardness came only from
// refuted hypotheses loses its lower bound; a problem that also hangs below a
// hypothesis that still stands keeps one ("kept"). A hypothesis with arrows into
// it (OV, CNF-SAT) counts on its own, so it can outlive the ones above it. A root
// hypothesis rests on nothing: the arrows into it close equivalences (Valiant's
// parser into BMM, say), so the walk up from a problem stops there.
function statuses(key, list) {
  const st = new Map(), why = new Map();
  const solved = new Set(list.flatMap(p => p.solved));
  const fast = new Set(solved);
  const q = [...solved];
  while (q.length) {
    const v = q.shift();
    for (const e of inE.get(v)) if (e.transfer !== false && !fast.has(e.from)) { fast.add(e.from); q.push(e.from); }
  }
  for (const n of nodes) {
    if (solved.has(n.id)) { st.set(n.id, 'solved'); continue; }
    if (fast.has(n.id)) { st.set(n.id, n.hypothesis ? 'refuted' : 'faster'); continue; }
    const anc = new Set([n.id]), stack = [n.id];
    while (stack.length) {
      const v = stack.pop();
      if (isRoot(v)) continue;
      for (const e of inE.get(v)) if (e.transfer !== false && !anc.has(e.from)) { anc.add(e.from); stack.push(e.from); }
    }
    const hyps = [...anc].filter(id => isRoot(id) || byId.get(id).hypothesis);
    const gone = hyps.filter(id => fast.has(id)), left = hyps.filter(id => !fast.has(id));
    if (!gone.length) continue;
    st.set(n.id, left.length ? 'kept' : 'lost');
    why.set(n.id, { gone, left: left.filter(id => id !== n.id) });
  }
  return { key, papers: list, solved, fast, st, why };
}
// The view that stands for what is known now: every paper at once.
const nowKey = () => papers.length > 1 ? 'all' : papers.length ? papers[0].key : null;
function refutedNow(id) {
  const s = VIEWS.get(nowKey())?.st.get(id);
  return s === 'refuted' || (s === 'solved' && byId.get(id).hypothesis);
}
// Which of the view's papers solve or refute a node directly or through arrows.
const papersFor = id => VIEW.papers.filter(p => VIEWS.get(p.key).fast.has(id));

function chainTo(id) {                         // canonical edges root -> ... -> id
  const out = [];
  let e = parentEdge.get(id);
  while (e) { out.unshift(e); e = parentEdge.get(e.from); }
  return out;
}

function bfs(src, skip) {                      // shortest paths over direct edges
  const prev = new Map([[src, null]]);
  const q = [src];
  while (q.length) {
    const u = q.shift();
    for (const e of outE.get(u)) {
      if (e === skip || prev.has(e.to)) continue;
      prev.set(e.to, e);
      q.push(e.to);
    }
  }
  return prev;
}
function pathFrom(prev, target) {
  const p = [];
  let e = prev.get(target);
  while (e) { p.unshift(e); e = prev.get(e.from); }
  return p;
}

// ----------------------------------------------------------------- layout
const LEVEL_H = 40, SPACING = 44, MIN_RING = 40;
function layout() {
  pos = new Map();
  const kids = new Map(nodes.map(n => [n.id, []]));
  for (const e of edges) if (e.primary) kids.get(e.from).push(e.to);
  for (const n of nodes) if (n.near && !parentEdge.has(n.id)) kids.get(n.near).push(n.id);
  const leaves = new Map(), depth = new Map();
  const walk = (id, d) => {
    depth.set(id, d);
    const k = kids.get(id);
    const c = k.length ? k.reduce((s2, c2) => s2 + walk(c2, d + 1), 0) : 1;
    leaves.set(id, c);
    return c;
  };
  for (const id of ROOTS) walk(id, 0);
  for (const list of kids.values()) {
    list.sort((a, b) => CAT_ORDER.indexOf(byId.get(a).cat) - CAT_ORDER.indexOf(byId.get(b).cat)
      || leaves.get(b) - leaves.get(a) || a.localeCompare(b));
  }
  const maxD = Math.max(...depth.values());
  const height = d => (maxD / 2 - d) * LEVEL_H;
  const subtree = id => [id, ...kids.get(id).flatMap(subtree)];

  if (ROOTS.length === 1) {
    for (const p of radial(ROOT, nodes.map(n => n.id), kids, leaves, depth)) {
      pos.set(p.id, new THREE.Vector3(p.x, height(p.d), p.z));
    }
  } else {
    // Several roots (the hypotheses of the P map): each one's tree becomes a
    // cone. The cone joined by reductions to the most other families (3SUM)
    // goes in the middle; the others stand around it, same colors side by side
    // and families joined by reductions next to each other, and slide in.
    const coneOf = new Map();
    const cones = ROOTS.slice().sort((a, b) => leaves.get(b) - leaves.get(a) || a.localeCompare(b)).map((id, i) => {
      const members = subtree(id);
      for (const m of members) if (!coneOf.has(m)) coneOf.set(m, i);
      const P = radial(id, members, kids, leaves, depth);
      const cats = new Set(members.map(m => byId.get(m).cat));
      return { P, r: Math.max(...P.map(p => Math.hypot(p.x, p.z))) + CONE_PAD, cat: byId.get(id).cat, cats, x: 0, z: 0 };
    });
    const links = new Map(), reachCats = cones.map(() => new Set());
    for (const e of edges) {
      const a = coneOf.get(e.from), b = coneOf.get(e.to);
      if (a === undefined || b === undefined || a === b) continue;
      const k = a < b ? `${a},${b}` : `${b},${a}`;
      links.set(k, (links.get(k) || 0) + 1);
      if (cones[a].cat !== cones[b].cat) { reachCats[a].add(cones[b].cat); reachCats[b].add(cones[a].cat); }
    }
    const hub = cones.map((_, i) => i).sort((a, b) => reachCats[b].size - reachCats[a].size)[0];
    // cones that share a color (like Gap Block Disjointness and the orange
    // problems under SETH) are kept side by side
    const shareColor = (a, b) => [...cones[a].cats].some(c => cones[b].cats.has(c));
    packDiscs(cones, links, CONE_GAP, true, hub, (a, b) => shareColor(a, b) ? 50 : 0);
    // A cone holding members colored like another family (the orange problems
    // under SETH) turns about its root so that they face that family's cone,
    // with its other links to the rest of the map as a tiebreak.
    const local = new Map();
    cones.forEach((c, i) => { for (const p of c.P) if (coneOf.get(p.id) === i) local.set(p.id, p); });
    const theta = cones.map(() => 0);
    const at = (id, th = theta[coneOf.get(id)]) => {
      const c = cones[coneOf.get(id)], p = local.get(id), cs = Math.cos(th), sn = Math.sin(th);
      return [c.x + p.x * cs - p.z * sn, c.z + p.x * sn + p.z * cs];
    };
    const homes = cat => cones.filter(c => c.cat === cat);
    for (let pass = 0; pass < 3; pass++) {
      cones.forEach((c, i) => {
        const cross = edges.filter(e => (coneOf.get(e.from) === i) !== (coneOf.get(e.to) === i));
        const guests = [...local.keys()].filter(id => coneOf.get(id) === i && byId.get(id).cat !== c.cat && homes(byId.get(id).cat).length);
        if (!guests.length) return;
        let best = 0, bestCost = Infinity;
        for (let k = 0; k < 72; k++) {
          const th = k * Math.PI / 36;
          let cost = 0;
          for (const e of cross) {
            const [ax, az] = coneOf.get(e.from) === i ? at(e.from, th) : at(e.from);
            const [bx, bz] = coneOf.get(e.to) === i ? at(e.to, th) : at(e.to);
            cost += Math.hypot(ax - bx, az - bz);
          }
          for (const id of guests) {
            const [x, z] = at(id, th);
            cost += 12 * Math.min(...homes(byId.get(id).cat).map(h => Math.hypot(x - h.x, z - h.z)));
          }
          if (cost < bestCost - 1e-6) { bestCost = cost; best = th; }
        }
        theta[i] = best;
      });
    }
    for (const id of local.keys()) {
      const [x, z] = at(id);
      pos.set(id, new THREE.Vector3(x, height(local.get(id).d), z));
    }
  }
  for (const n of nodes) if (!pos.has(n.id)) { console.warn(tab, 'not placed', n.id); pos.set(n.id, new THREE.Vector3()); }
  const bbox = new THREE.Box3();
  for (const p of pos.values()) bbox.expandByPoint(p);
  center = bbox.getCenter(new THREE.Vector3());
  sphere = new THREE.Sphere();
  bbox.getBoundingSphere(sphere);
}
const CONE_PAD = 24, CONE_GAP = 30, CONE_SPACING = 60;

// Pack discs {r, x, z} (cones, or groups of cones) into a round cluster: start
// them on a circle, then pull everything toward the middle and push overlapping
// discs apart. With `reorder`, first pick the order around the circle that
// keeps discs joined by many reductions (or bonded, like same colors) close
// together. With a `hub`, that disc stays at the center and the others ring it.
function packDiscs(D, links, gap, reorder = false, hub = -1, bond = () => 0) {
  if (D.length === 1) { D[0].x = D[0].z = 0; return; }
  let order = D.map((_, i) => i).filter(i => i !== hub);
  if (reorder && order.length <= 10) {          // try every circular order (first disc fixed; Heap's algorithm)
    const w = (a, b) => (links.get(a < b ? `${a},${b}` : `${b},${a}`) || 0) + bond(a, b);
    const cost = o => {
      let c = 0;
      for (let i = 0; i < o.length; i++) for (let j = i + 1; j < o.length; j++) c += w(o[i], o[j]) * Math.min(j - i, o.length - j + i);
      return c;
    };
    const rest = order.slice(1), m = rest.length, cnt = new Array(m).fill(0);
    let best = order.slice(), bestCost = cost(best);
    for (let i = 0; i < m;) {
      if (cnt[i] < i) {
        const k = i % 2 === 0 ? 0 : cnt[i];
        [rest[k], rest[i]] = [rest[i], rest[k]];
        const o = [order[0], ...rest], c = cost(o);
        if (c < bestCost) { best = o; bestCost = c; }
        cnt[i]++;
        i = 0;
      } else { cnt[i] = 0; i++; }
    }
    order = best;
  }
  const Rc = order.reduce((s2, i) => s2 + 2 * D[i].r + gap, 0) / (2 * Math.PI);
  const ang = new Map();
  let arc = 0;
  for (const i of order) {                       // angular slots in proportion to size
    ang.set(i, (arc + D[i].r + gap / 2) / Rc);
    arc += 2 * D[i].r + gap;
  }
  if (hub >= 0) {
    // Keep every disc on its own spoke and slide it in until it touches the hub
    // or a neighbor, so the cluster stays round.
    D[hub].x = D[hub].z = 0;
    const rad = new Map(order.map(i => [i, 1.5 * (Rc + D[hub].r + Math.max(...order.map(k => D[k].r)))]));
    const place = (i, rho) => { D[i].x = rho * Math.cos(ang.get(i)); D[i].z = rho * Math.sin(ang.get(i)); };
    for (const i of order) place(i, rad.get(i));
    const free = i => order.every(j => j === i || Math.hypot(D[i].x - D[j].x, D[i].z - D[j].z) >= D[i].r + D[j].r + gap - 1e-6);
    for (let pass = 0; pass < 40; pass++) {
      for (const i of order) {
        let lo = D[hub].r + gap + D[i].r, hi = rad.get(i);
        place(i, lo);
        if (!free(i)) {
          for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; place(i, m); if (free(i)) hi = m; else lo = m; }
          place(i, hi);
        }
        rad.set(i, Math.hypot(D[i].x, D[i].z));
      }
    }
    return;
  }
  for (const i of order) { D[i].x = Rc * Math.cos(ang.get(i)); D[i].z = Rc * Math.sin(ang.get(i)); }
  for (let it = 0; it < 600; it++) {
    for (const d of D) { d.x *= 0.97; d.z *= 0.97; }
    for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) {
      const A = D[i], B = D[j];
      const dx = B.x - A.x, dz = B.z - A.z, dd = Math.hypot(dx, dz) + 1e-6;
      const overlap = A.r + B.r + gap - dd;
      if (overlap > 0) {
        const ux = dx / dd, uz = dz / dd, wa = B.r / (A.r + B.r), wb = 1 - wa;
        A.x -= ux * overlap * wa; A.z -= uz * overlap * wa;
        B.x += ux * overlap * wb; B.z += uz * overlap * wb;
      }
    }
  }
  let cx = 0, cz = 0, area = 0;                  // center the cluster
  for (const d of D) { cx += d.x * d.r * d.r; cz += d.z * d.r * d.r; area += d.r * d.r; }
  for (const d of D) { d.x -= cx / area; d.z -= cz / area; }
}

// One tree laid out around its root: each level is a ring whose circumference
// fits its problems, children get angles in proportion to their leaves, and a
// short force relaxation spreads crowded spots. Returns local {id, d, x, z}.
function radial(rootId, members, kids, leaves, depth) {
  const inTree = new Set(members);
  const ang = new Map();
  const place = (id, a0, a1) => {
    ang.set(id, (a0 + a1) / 2);
    let a = a0;
    for (const c of kids.get(id)) {
      const span = (a1 - a0) * leaves.get(c) / leaves.get(id);
      place(c, a, a + span);
      a += span;
    }
  };
  place(rootId, 0, Math.PI * 2);
  const perLevel = new Map();
  for (const id of members) perLevel.set(depth.get(id), (perLevel.get(depth.get(id)) || 0) + 1);
  const spacing = ROOTS.length > 1 ? CONE_SPACING : SPACING;   // cones have room to spread
  const ringR = d => d === 0 ? 0 : Math.max(MIN_RING, perLevel.get(d) * spacing / (2 * Math.PI));
  const P = members.map(id => {
    const d = depth.get(id), a = ang.get(id) ?? 0;
    return { id, d, x: Math.cos(a) * ringR(d), z: Math.sin(a) * ringR(d) };
  });
  const idx = new Map(P.map((p, i) => [p.id, i]));
  const springs = edges.filter(e => inTree.has(e.from) && inTree.has(e.to))
    .map(e => [idx.get(e.from), idx.get(e.to), e.primary ? 0.012 : 0.004]);
  const ITER = 600;
  for (let it = 0; it < ITER; it++) {
    const cool = 1 - it / ITER;
    const F = P.map(() => [0, 0]);
    for (let i = 0; i < P.length; i++) {
      for (let j = i + 1; j < P.length; j++) {
        const dx = P[i].x - P[j].x, dz = P[i].z - P[j].z, dy = P[i].d - P[j].d;
        const w = Math.exp(-dy * dy * 1.1);
        if (w < 0.02) continue;
        const d2 = dx * dx + dz * dz;
        const dh = Math.sqrt(d2) + 1e-6;
        const f = 900 * w / (d2 + 30);
        F[i][0] += f * dx / dh; F[i][1] += f * dz / dh;
        F[j][0] -= f * dx / dh; F[j][1] -= f * dz / dh;
      }
    }
    for (const [a, b, k] of springs) {
      const dx = P[b].x - P[a].x, dz = P[b].z - P[a].z;
      F[a][0] += k * dx; F[a][1] += k * dz;
      F[b][0] -= k * dx; F[b][1] -= k * dz;
    }
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      if (p.id === rootId) continue;
      const r = Math.hypot(p.x, p.z) + 1e-6, target = ringR(p.d);
      F[i][0] += 0.02 * (target - r) * p.x / r;
      F[i][1] += 0.02 * (target - r) * p.z / r;
      const step = 2.2 * cool + 0.05;
      p.x += Math.max(-step, Math.min(step, F[i][0]));
      p.z += Math.max(-step, Math.min(step, F[i][1]));
    }
  }
  return P;
}

// ------------------------------------------------------------------ scene
const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(0x0d0f16, 1);
stage.appendChild(renderer.domElement);
const labelRenderer = new CSS2DRenderer();
labelRenderer.domElement.className = 'labels';
stage.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0d0f16, 0.0011);
const camera = new THREE.PerspectiveCamera(48, 1, 1, 6000);
const controls = new OrbitControls(camera, stage);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 30;
controls.maxDistance = 1400;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.35;

scene.add(new THREE.AmbientLight(0xffffff, 0.55));
const sun = new THREE.DirectionalLight(0xffffff, 1.1);
sun.position.set(1, 2, 1.4);
scene.add(sun);

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const GLOW = glowTexture();
const DOT = glowTexture();
const sphereGeo = new THREE.SphereGeometry(1, 32, 20);
const coneGeo = new THREE.ConeGeometry(1, 1, 14);
coneGeo.translate(0, -0.5, 0);                 // apex at the origin, pointing +y
const UP = new THREE.Vector3(0, 1, 0);
const lineMats = [];                           // every LineMaterial, for resolution updates
const catColor = id => new THREE.Color(categories[byId.get(id).cat].color);

function buildScene() {
  group = new THREE.Group();
  scene.add(group);
  if (ROOTS.length === 1) {
    const rootGlow = new THREE.PointLight(categories[byId.get(ROOT).cat].color, 2.2, 260, 1.2);
    rootGlow.position.copy(pos.get(ROOT));
    group.add(rootGlow);
  }
  const rootR = ROOTS.length === 1 ? 6.5 : 4.6;

  nodeObj = new Map();
  nodeMeshes = [];
  for (const n of nodes) {
    const deg = outE.get(n.id).length + inE.get(n.id).length;
    const root = isRoot(n.id);
    const r = root ? rootR : 2.5 + 0.38 * Math.sqrt(deg);
    const color = catColor(n.id);
    const g = new THREE.Group();
    g.position.copy(pos.get(n.id));
    const mat = new THREE.MeshStandardMaterial({
      color, emissive: color, emissiveIntensity: root ? 0.8 : 0.35,
      roughness: 0.45, metalness: 0.1, transparent: true,
    });
    const mesh = new THREE.Mesh(sphereGeo, mat);
    mesh.scale.setScalar(r);
    mesh.userData = { kind: 'node', id: n.id };
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: GLOW, color, transparent: true, opacity: root ? 0.55 : 0.22,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    halo.scale.setScalar(r * (root ? 5.5 : 5));
    const div = document.createElement('div');
    div.className = 'label' + (root ? ' root' : '') + (refutedNow(n.id) ? ' refuted' : '');
    if (root && ROOTS.length > 1) div.style.color = categories[n.cat].color;
    div.textContent = n.name;
    if (refutedNow(n.id)) {                    // a small tag rather than a strikethrough, so the name stays readable
      const tagEl = document.createElement('span');
      tagEl.className = 'tag';
      tagEl.textContent = 'refuted';
      div.append(tagEl);
      div.title = 'Hypothesis refuted in 2026';
    }
    div.addEventListener('click', ev => { ev.stopPropagation(); select({ type: 'node', id: n.id }, true); });
    div.addEventListener('pointerenter', () => setHover({ kind: 'node', id: n.id }, null));
    div.addEventListener('pointerleave', () => setHover(null, null));
    const label = new CSS2DObject(div);
    label.position.set(0, -r - 3.2, 0);
    g.add(mesh, halo, label);
    group.add(g);
    nodeMeshes.push(mesh);
    nodeObj.set(n.id, { group: g, mesh, halo, label, div, r, baseEmissive: mat.emissiveIntensity, baseHalo: halo.material.opacity });
  }

  // direct edges: gently curved, colored from source to target, arrowhead at target
  edgeObj = new Map();
  edgeLines = [];
  for (const e of edges) {
    const a = pos.get(e.from), b = pos.get(e.to);
    const len = a.distanceTo(b);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const radial = new THREE.Vector3(mid.x, 0, mid.z);
    if (radial.lengthSq() < 1e-6) radial.set(1, 0, 0);
    radial.normalize();
    const ctrl = mid.clone().addScaledVector(radial, len * 0.08);
    if (edgeById.has(`${e.to}>${e.from}`)) {   // two-way pair: bow them apart
      const side = new THREE.Vector3().subVectors(b, a).cross(UP);
      if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
      ctrl.addScaledVector(side.normalize(), len * 0.14);
    }
    const curve = new THREE.QuadraticBezierCurve3(a.clone(), ctrl, b.clone());
    const ra = nodeObj.get(e.from).r, rb = nodeObj.get(e.to).r;
    const arrowLen = e.primary ? 4.2 : 3.4;
    const t0 = Math.min(0.45, (ra + 0.8) / len), t1 = Math.max(0.55, 1 - (rb + 0.6) / len);
    const tA = Math.max(0.55, 1 - (rb + 0.6 + arrowLen) / len);
    const N = 24, P = [], C = [];
    const ca = catColor(e.from), cb = catColor(e.to);
    for (let i = 0; i <= N; i++) {
      const t = t0 + (tA - t0) * i / N;
      const p = curve.getPoint(t);
      P.push(p.x, p.y, p.z);
      const c = ca.clone().lerp(cb, i / N);
      C.push(c.r, c.g, c.b);
    }
    const geo = new LineGeometry();
    geo.setPositions(P);
    geo.setColors(C);
    const mat = new LineMaterial({
      color: 0xffffff, vertexColors: true, linewidth: e.primary ? 2.4 : 1.3,
      transparent: true, opacity: e.primary ? 0.85 : 0.5, depthWrite: false, worldUnits: false,
    });
    mat.resolution.set(window.innerWidth, window.innerHeight);
    lineMats.push(mat);
    const line = new Line2(geo, mat);
    line.computeLineDistances();
    line.userData = { kind: 'edge', id: e.id };
    group.add(line);
    edgeLines.push(line);
    const tip = curve.getPoint(t1), tail = curve.getPoint(tA);
    const dir = new THREE.Vector3().subVectors(tip, tail).normalize();
    const arrow = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: cb, transparent: true, opacity: e.primary ? 0.95 : 0.6, depthWrite: false }));
    const w = e.primary ? 1.5 : 1.15;
    arrow.scale.set(w, tip.distanceTo(tail), w);
    arrow.position.copy(tip);
    arrow.quaternion.setFromUnitVectors(UP, dir);
    arrow.userData = { kind: 'edge', id: e.id };
    group.add(arrow);
    edgeObj.set(e.id, { line, arrow, curve, t0, t1, primary: !!e.primary });
  }

  impliedAll = impliedSegments(implied, 0.2);
  impliedAll.visible = false;
  group.add(impliedAll);

  ambient = makeFlowLayer(Math.max(1, edges.length), 5 * renderer.getPixelRatio(), 0.55);
  hot = makeFlowLayer(400, 8 * renderer.getPixelRatio(), 0.95);
  setFlows(ambient, edges.filter(e => e.primary).map((e, i) => ({
    edge: edgeObj.get(e.id), phase: (i * 0.618) % 1, speed: 0.12, color: catColor(e.to),
  })));
}

// implied edges: dashed straight segments
function impliedSegments(list, opacity) {
  const P = [], C = [];
  for (const imp of list) {
    const a = pos.get(imp.from), b = pos.get(imp.to);
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    dir.divideScalar(len);
    const pa = a.clone().addScaledVector(dir, nodeObj.get(imp.from).r + 1);
    const pb = b.clone().addScaledVector(dir, -(nodeObj.get(imp.to).r + 1));
    P.push(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z);
    const ca = catColor(imp.from), cb = catColor(imp.to);
    C.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const m = new THREE.LineDashedMaterial({ vertexColors: true, dashSize: 1.8, gapSize: 2.4, transparent: true, opacity, depthWrite: false });
  const seg = new THREE.LineSegments(g, m);
  seg.computeLineDistances();
  return seg;
}
let impliedSel = null;

// particles: little lights flowing along edges in the direction of hardness
function makeFlowLayer(capacity, size, opacity) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(capacity * 3), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(capacity * 3), 3));
  g.setDrawRange(0, 0);
  const m = new THREE.PointsMaterial({ size, map: DOT, vertexColors: true, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: false });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  group.add(pts);
  return { pts, flows: [], capacity };
}
function setFlows(layer, list) {
  layer.flows = list.slice(0, layer.capacity);
  const col = layer.pts.geometry.getAttribute('color');
  layer.flows.forEach((f, i) => { col.setXYZ(i, f.color.r, f.color.g, f.color.b); });
  col.needsUpdate = true;
  layer.pts.geometry.setDrawRange(0, layer.flows.length);
}

// Build both graphs once; labels of the hidden one are hidden too (CSS2D labels
// ignore their parent's visibility).
for (const [key, data] of Object.entries(DATASETS)) {
  if (!data) continue;
  prepareGraph(key, data);
  buildScene();
  CTX[key] = snapshot();
}
function showGroup(key, on) {
  const c = CTX[key];
  c.group.visible = on;
  for (const o of c.nodeObj.values()) { o.label.visible = on; if (!on) o.div.style.display = 'none'; }
}

// ----------------------------------------------------------- camera fit
function homeView() {
  const vfov = THREE.MathUtils.degToRad(camera.fov);
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
  const dir = new THREE.Vector3(0, ROOTS.length > 1 ? 1.0 : 0.62, 1).normalize();
  let dist;
  if (ROOTS.length > 1) {
    // The round P map: find the closest distance at which every problem projects
    // inside the screen with room left for labels. (Its tall cones make a
    // bounding sphere far too generous.)
    const cam = new THREE.PerspectiveCamera(camera.fov, camera.aspect, 1, 20000);
    const v = new THREE.Vector3();
    const mx = 0.84, my = 0.8;
    const fits = d => {
      cam.position.copy(center).addScaledVector(dir, d);
      cam.lookAt(center);
      cam.updateMatrixWorld();
      for (const p of pos.values()) {
        v.copy(p).project(cam);
        if (v.z > 1 || Math.abs(v.x) > mx || Math.abs(v.y) > my) return false;
      }
      return true;
    };
    let lo = 10, hi = 20000;
    for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (fits(m)) hi = m; else lo = m; }
    dist = hi;
  } else {
    // fit the bounding sphere; on portrait screens let a tall tree run off the
    // sides a little rather than shrink everything
    dist = sphere.radius / Math.sin(Math.min(vfov, hfov) / 2) * (camera.aspect < 1 ? 0.72 : 0.92);
  }
  controls.maxDistance = Math.max(1400, dist * 1.6);   // a narrow phone may need to stand far back
  return { target: center.clone(), pos: center.clone().addScaledVector(dir, dist) };
}

const view = { panelX: 0, panelY: 0, targetX: 0, targetY: 0 };
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
  camera.aspect = w / h;
  for (const m of lineMats) m.resolution.set(w, h);
  updateViewOffset(true);
}
function updateViewOffset(snap) {
  const w = window.innerWidth, h = window.innerHeight;
  const open = !panel.hidden;
  const mobile = w <= 760;
  view.targetX = open && !mobile ? Math.min(440, w * 0.5) / 2 : 0;
  view.targetY = open && mobile ? h * 0.62 / 2 * 0.8 : 0;
  if (snap) { view.panelX = view.targetX; view.panelY = view.targetY; }
  camera.setViewOffset(w, h, view.panelX, view.panelY, w, h);
  camera.updateProjectionMatrix();
}

// ------------------------------------------------------------- selection
let sel = null;                                // {type:'node'|'edge'|'implied'|'cat', id}
let hoverTarget = null;
let showImplied = false;

let overlay = false;                          // the 2026 view on the P map
let paperView = 'all';                        // which of its tabs: one paper, or all of them
const STATUS_COLORS = { solved: '#ffe066', refuted: '#ff6b6b', faster: '#7fd49a', lost: '#7c86a8' };
const STATUS_TEXT = {
  solved: 'Solved directly by a 2026 paper', refuted: 'Hypothesis refuted', faster: 'Faster algorithm follows',
  lost: 'Lower bound lost', kept: 'Still hard under another hypothesis', none: 'Unaffected',
};
function overlaySets() {                       // what the 2026 view lights up
  const hotNodes = new Set(), hotEdges = new Set(), back = new Set();
  for (const n of nodes) if (STATUS.has(n.id)) hotNodes.add(n.id);
  for (const e of edges) {
    const a = STATUS.get(e.from), b = STATUS.get(e.to);
    const fastA = a === 'faster' || a === 'refuted' || a === 'solved', fastB = b === 'faster' || b === 'refuted' || b === 'solved';
    if (fastA && fastB) { hotEdges.add(e.id); back.add(e.id); }      // algorithms flow back along these
  }
  return { hotNodes, hotEdges, hotImplied: [], back };
}
function highlightSets() {
  const hotNodes = new Set(), hotEdges = new Set(), hotImplied = [];
  if (overlay && (!sel || sel.type === 'paper')) return overlaySets();
  if (!sel || sel.type === 'paper') return null;
  if (sel.type === 'node') {
    hotNodes.add(sel.id);
    for (const e of [...inE.get(sel.id), ...outE.get(sel.id)]) { hotEdges.add(e.id); hotNodes.add(e.from); hotNodes.add(e.to); }
    for (const e of chainTo(sel.id)) { hotEdges.add(e.id); hotNodes.add(e.from); }
  } else if (sel.type === 'edge') {
    const e = edgeById.get(sel.id);
    hotEdges.add(e.id); hotNodes.add(e.from); hotNodes.add(e.to);
    for (const c of chainTo(e.from)) { hotEdges.add(c.id); hotNodes.add(c.from); }
  } else if (sel.type === 'implied') {
    const imp = impliedById.get(sel.id);
    hotNodes.add(imp.from); hotNodes.add(imp.to);
    for (const e of imp.path) { hotEdges.add(e.id); hotNodes.add(e.from); hotNodes.add(e.to); }
    hotImplied.push(imp);
  } else if (sel.type === 'cat') {
    for (const n of nodes) if (n.cat === sel.id) hotNodes.add(n.id);
    for (const e of edges) if (hotNodes.has(e.from) && hotNodes.has(e.to)) hotEdges.add(e.id);
  }
  return { hotNodes, hotEdges, hotImplied };
}

function applyHighlight() {
  const h = highlightSets();
  const focusId = sel && sel.type === 'node' ? sel.id : null;
  for (const n of nodes) {
    const o = nodeObj.get(n.id);
    const on = !h || h.hotNodes.has(n.id);
    const c = overlay && STATUS_COLORS[STATUS.get(n.id)] ? new THREE.Color(STATUS_COLORS[STATUS.get(n.id)]) : catColor(n.id);
    o.mesh.material.color.copy(c);
    o.mesh.material.emissive.copy(c);
    o.halo.material.color.copy(c);
    o.mesh.material.opacity = on ? 1 : 0.16;
    o.mesh.material.emissiveIntensity = n.id === focusId ? 0.95 : o.baseEmissive;
    o.halo.material.opacity = n.id === focusId ? 0.6 : on ? o.baseHalo : 0.04;
    o.dim = !on;
    o.div.classList.toggle('sel', n.id === focusId);
  }
  for (const e of edges) {
    const o = edgeObj.get(e.id);
    const on = !h || h.hotEdges.has(e.id);
    const base = e.primary ? 0.85 : 0.5;
    o.line.material.opacity = h ? (on ? 1 : 0.05) : base;
    o.line.material.linewidth = (e.primary ? 2.4 : 1.3) * (h && on ? 1.35 : 1);
    o.arrow.material.opacity = h ? (on ? 1 : 0.06) : (e.primary ? 0.95 : 0.6);
  }
  ambient.pts.visible = !h;
  const flows = [];
  if (h) {
    let i = 0;
    for (const id of h.hotEdges) {
      const e = edgeById.get(id);
      const back = h.back && h.back.has(id);
      const color = back ? new THREE.Color(STATUS_COLORS.faster) : catColor(e.to);
      for (let k = 0; k < 2; k++) flows.push({ edge: edgeObj.get(id), phase: (i * 0.37 + k * 0.5) % 1, speed: back ? -0.22 : 0.22, color });
      i++;
    }
  }
  setFlows(hot, flows);
  refreshImplied(h);
}

function refreshImplied(h) {
  if (impliedSel) { impliedSel.parent.remove(impliedSel); impliedSel.geometry.dispose(); impliedSel.material.dispose(); impliedSel = null; }
  // Implied on: the selected problem's implied pairs, or all of them when no problem is selected
  impliedAll.visible = showImplied && (!sel || sel.type === 'cat');
  impliedAll.material.opacity = h ? 0.06 : 0.2;
  let list = [];
  if (h && h.hotImplied.length) list = h.hotImplied;
  else if (showImplied && sel && sel.type === 'node') list = implied.filter(i => i.from === sel.id || i.to === sel.id);
  if (list.length) {
    impliedSel = impliedSegments(list, 0.6);
    group.add(impliedSel);
  }
}

function hashFor(s) {
  if (s && s.type === 'paper') return `#${tab}/2026${VIEW.key === nowKey() ? '' : '/' + VIEW.key}`;
  if (!s || s.type === 'cat') return tab === 'np' ? '' : '#' + tab;
  return '#' + (tab === 'np' ? '' : tab + '/') + s.id;
}

function select(s, focus) {
  sel = s;
  controls.autoRotate = false;
  applyHighlight();
  if (!s || s.type === 'cat') {
    closePanel(!s);
  } else if (s.type === 'paper') {
    renderPanel();
  } else {
    renderPanel();
    if (focus) focusOn(s);
  }
  document.querySelectorAll('#legend-cats li').forEach(li => li.classList.toggle('on', !!s && s.type === 'cat' && li.dataset.cat === s.id));
  const hash = hashFor(s);
  if (location.hash !== hash) history.replaceState(null, '', hash || location.pathname + location.search);
}

let tween = null;
function focusOn(s) {
  let p;
  if (s.type === 'node') p = pos.get(s.id).clone();
  else if (s.type === 'edge') { const e = edgeById.get(s.id); p = pos.get(e.from).clone().lerp(pos.get(e.to), 0.5); }
  else if (s.type === 'implied') { const i = impliedById.get(s.id); p = pos.get(i.from).clone().lerp(pos.get(i.to), 0.5); }
  if (!p) return;
  const offset = camera.position.clone().sub(controls.target);
  let dist = offset.length();
  if (s.type === 'node') dist = Math.min(Math.max(dist, 200), 320);
  else {
    const span = s.type === 'edge' ? pos.get(edgeById.get(s.id).from).distanceTo(pos.get(edgeById.get(s.id).to))
      : pos.get(impliedById.get(s.id).from).distanceTo(pos.get(impliedById.get(s.id).to));
    dist = Math.min(Math.max(span * 1.8, 150), 520);
  }
  tween = {
    t: 0, dur: 0.8,
    fromTarget: controls.target.clone(), toTarget: p,
    fromPos: camera.position.clone(), toPos: p.clone().add(offset.normalize().multiplyScalar(dist)),
  };
}

function goHome() {
  const home = homeView();
  controls.autoRotate = false;
  tween = { t: 0, dur: 0.9, fromTarget: controls.target.clone(), toTarget: home.target,
            fromPos: camera.position.clone(), toPos: home.pos };
}

// ------------------------------------------------------------------ panel
const panel = document.getElementById('panel');
const panelBody = document.getElementById('panel-body');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const math = el => {
  if (window.renderMathInElement) {
    window.renderMathInElement(el, { delimiters: [{ left: '$', right: '$', display: false }], throwOnError: false });
  }
};
const dot = id => `<span class="dot" style="background:${categories[byId.get(id).cat].color}"></span>`;
const nlink = id => `<button class="nlink" data-node="${id}">${esc(byId.get(id).name)}</button>`;
const elink = (e, text) => `<button class="nlink" data-edge="${e.id}">${text}</button>`;
const refList = keys => keys.filter(k => REFS[k]).map(k => {
  const r = REFS[k];
  const links = [r.url ? `<a href="${r.url}" target="_blank" rel="noopener">link</a>` : '', r.read ? `<a href="${r.read}" target="_blank" rel="noopener">scan</a>` : ''].filter(Boolean).join(' · ');
  return `<li>${esc(r.text)}${links ? ' ' + links : ''}</li>`;
}).join('');
const refShort = keys => keys.filter(k => REFS[k]).map(k => esc(SHORT[k] || k)).join('; ');

function chainHTML(list) {
  if (!list.length) return '';
  const parts = [nlink(list[0].from)];
  for (const e of list) parts.push(`<span class="arrow">${elink(e, '&rarr;')}</span>`, nlink(e.to));
  return `<div class="chain">${parts.join(' ')}</div>`;
}

function verifyHTML(e) {
  const names = [].concat(e.check || []);
  if (!names.length && tab === 'p') {
    const immediate = e.technique === 'restriction' || e.technique === 'special case' || e.technique === 'direct';
    return `<div class="verify">${immediate ? 'Immediate from the definitions, so there is nothing to machine-check.'
      : 'Not machine-checked: the construction is summarized from the sources listed.'}</div>`;
  }
  if (!names.length) {
    const immediate = e.technique === 'restriction';
    return `<div class="verify">${immediate ? 'Immediate from the definitions (a special case), so there is nothing to machine-check.'
      : 'Not machine-checked: the construction is summarized from the sources listed.'}</div>`;
  }
  const lines = names.map(name => {
    const c = CHECKS[name];
    const tag = names.length > 1 ? `<span class="sub">${esc(name.replace(/^.*?\(|\)$/g, '').replace('AS PRINTED', 'as printed'))}:</span> ` : '';
    if (!c) return `${tag}check not run yet`;
    if (!c.ok) return `${tag}<b style="color:#ff8f8f">check failed</b>`;
    if (c.kind === 'counterexample') return `${tag}<b>&#10003;</b> the checker finds a counterexample to the printed version (after ${c.trials} random instance${c.trials > 1 ? 's' : ''}).`;
    if (c.kind === 'exhaustive') return `${tag}<b>&#10003;</b> checked exhaustively (${c.trials.toLocaleString()} cases).`;
    if (c.kind === 'function') return `${tag}<b>&#10003;</b> ${c.trials} random small instances give the same output computed directly and through the reduction.`;
    return `${tag}<b>&#10003;</b> ${c.trials} random small instances (${c.yes} yes, ${c.no} no) keep their answer under the reduction, by brute force on both sides.`;
  });
  const allOk = names.every(n => CHECKS[n] && CHECKS[n].ok);
  return `<div class="verify${allOk ? ' ok' : ''}">${lines.join('<br>')}</div>`;
}

function reductionBody(e, withAlso = true) {
  const parts = [];
  if (e.idea) parts.push(`<p class="idea">${esc(e.idea)}</p>`);
  if (e.steps && e.steps.length) parts.push(`<h4>Construction</h4><ul>${e.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ul>`);
  if (e.why && e.why.length) parts.push(`<h4>Why it works</h4><ul>${e.why.map(s => `<li>${esc(s)}</li>`).join('')}</ul>`);
  if (e.note) parts.push(`<p class="note">${esc(e.note)}</p>`);
  if (e.time) parts.push(`<p class="time"><span class="lbl">Running times</span> ${esc(e.time)}</p>`);
  if (withAlso && e.alsoPath) parts.push(`<p class="meta">Also implied by the path ${chainHTML(e.alsoPath)}</p>`);
  const meta = [];
  if (e.size) meta.push(`Output size: ${esc(e.size)}`);
  if (e.refs && e.refs.length) meta.push(`Source: ${refShort(e.refs)}`);
  if (meta.length) parts.push(`<p class="meta">${meta.join(' &nbsp;·&nbsp; ')}</p>`);
  parts.push(verifyHTML(e));
  return parts.join('');
}

function reductionCard(e, dirWord, other, open) {
  return `<details class="red"${open ? ' open' : ''}>
    <summary><span class="red-head"><span class="from">${dirWord}</span> ${dot(other)} ${esc(byId.get(other).name)}${e.primary ? '<span class="primary-tag">canonical</span>' : ''}</span>
    <span class="red-sub">${esc(e.title || '')}${e.technique ? ` <span class="tech">${esc(e.technique)}</span>` : ''}</span></summary>
    <div class="red-body">${reductionBody(e)}<p class="meta">${elink(e, 'Open this reduction')}</p></div>
  </details>`;
}

function nodePanel(id) {
  const n = byId.get(id);
  const cat = categories[n.cat];
  const chips = [`<span class="chip cat">${dot(id)}${esc(cat.name)}</span>`];
  if (n.gj) chips.push(`<span class="chip" title="Garey & Johnson (1979) appendix code">G&amp;J ${esc(n.gj)}</span>`);
  if (n.hypothesis) chips.push(`<span class="chip">${n.proven ? 'unconditional bound' : 'hypothesis'}</span>`);
  const st = STATUS.get(id);
  if (st) {
    const text = st === 'refuted' || (st === 'solved' && n.hypothesis) ? 'refuted in 2026' : st === 'solved' || st === 'faster' ? 'faster since 2026'
      : st === 'lost' ? 'lower bound lost in 2026' : n.hypothesis ? 'survives 2026' : 'bound survives 2026';
    chips.push(`<button class="chip status" data-paper="1" style="color:${STATUS_COLORS[st] || 'var(--muted)'}">${text}</button>`);
  }
  if (n.karp) chips.push(`<span class="chip" title="Number in Karp's 1972 list of 21">Karp #${n.karp}</span>`);
  const h = [];
  h.push(`<div class="chips">${chips.join('')}</div>`);
  h.push(`<h2>${esc(n.name)}</h2>`);
  if (n.full && n.full !== n.name) h.push(`<p class="full">${esc(n.full)}</p>`);
  if (n.play) h.push(`<p class="play"><a href="${esc(n.play.url)}">${esc(n.play.text)} &rarr;</a></p>`);
  const dl = [`<dt>Instance</dt><dd>${esc(n.instance)}</dd><dt>Question</dt><dd>${esc(n.question)}</dd>`];
  if (n.cert) dl.push(`<dt>${tab === 'np' ? 'Certificate (in NP)' : 'Membership'}</dt><dd>${esc(n.cert)}</dd>`);
  if (n.best) dl.push(`<dt>Best known algorithm</dt><dd>${esc(n.best)}</dd>`);
  if (n.hyp) dl.push(`<dt>${n.proven ? 'Lower bound (proved)' : 'Hypothesis'}</dt><dd>${esc(n.hyp)}</dd>`);
  if (n.lower) dl.push(`<dt>Conditional lower bound</dt><dd>${esc(n.lower)}</dd>`);
  h.push(`<dl class="def">${dl.join('')}</dl>`);
  if (st) h.push(statusCard(id, st));

  if (n.proof) {
    h.push(`<h3>${esc(n.proof.title)}</h3><ol>${n.proof.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`);
    h.push(`<p class="meta">Source: ${refShort(n.proof.refs)}</p>`);
  }
  const ins = inE.get(id);
  if (ins.length) {
    const chain = chainTo(id);
    h.push(`<h3>${chain.length ? TABS[tab].hard : 'Reductions into it'}</h3>`);
    if (chain.length > 1) h.push(`<h4>Canonical chain from ${esc(byId.get(chain[0].from).name)}</h4>${chainHTML(chain)}`);
    h.push(`<h4>Reductions into ${esc(n.name)}</h4>`);
    h.push(ins.map(e => reductionCard(e, 'from', e.from, e.primary)).join(''));
  }
  const outs = outE.get(id);
  h.push(`<h3>Hardness flows on to</h3>`);
  h.push(outs.length ? outs.map(e => reductionCard(e, 'to', e.to, false)).join('') : `<p class="empty">No reductions out of ${esc(n.name)} are drawn.</p>`);

  const impIn = implied.filter(i => i.to === id), impOut = implied.filter(i => i.from === id);
  if (impIn.length || impOut.length) {
    h.push(`<h3>Implied reductions</h3><p class="meta">Pairs joined only through a longer path; the reductions along it compose.</p>`);
    const list = (arr, other) => arr.map(i => `<li>${dot(i[other])}<button class="nlink" data-implied="${i.id}">${esc(byId.get(i[other]).name)}</button> <span class="meta">(${i.path.length} steps)</span></li>`).join('');
    if (impIn.length) h.push(`<details class="more"><summary>Implied from ${impIn.length} problem${impIn.length > 1 ? 's' : ''}</summary><ul>${list(impIn, 'from')}</ul></details>`);
    if (impOut.length) h.push(`<details class="more"><summary>Implies ${impOut.length} more</summary><ul>${list(impOut, 'to')}</ul></details>`);
  }
  if (n.notes && n.notes.length) h.push(`<h3>Notes</h3><ul>${n.notes.map(s => `<li>${esc(s)}</li>`).join('')}</ul>`);
  if (n.refs && n.refs.length) h.push(`<h3>Sources</h3><ol class="refs">${refList(n.refs)}</ol>`);
  return h.join('');
}

function edgePanel(id) {
  const e = edgeById.get(id);
  const chips = [];
  if (e.primary) chips.push(`<span class="chip" style="color:var(--sat)">canonical reduction</span>`);
  if (e.technique) chips.push(`<span class="chip">${esc(e.technique)}</span>`);
  const h = [];
  h.push(`<div class="chips">${chips.join('')}</div>`);
  h.push(`<h2>${esc(byId.get(e.from).name)} &rarr; ${esc(byId.get(e.to).name)}</h2>`);
  if (e.title) h.push(`<p class="full">${esc(e.title)}</p>`);
  if (tab === 'p' && e.transfer === false) h.push(`<p class="meta">${nlink(e.from)} reduces to ${nlink(e.to)}, but ${esc(byId.get(e.to).name)} is much harder, so no running-time savings carry over; the arrow records a special case or a decision-tree argument.</p>`);
  else if (tab === 'p') h.push(`<p class="meta">${nlink(e.from)} reduces to ${nlink(e.to)} by a fine-grained reduction: an algorithm for ${esc(byId.get(e.to).name)} that beats its known running time gives one for ${esc(byId.get(e.from).name)}, so ${esc(byId.get(e.to).name)} is at least as hard.</p>`);
  else h.push(`<p class="meta">${nlink(e.from)} &le;<sub>p</sub> ${nlink(e.to)}: every instance of ${esc(byId.get(e.from).name)} maps to an instance of ${esc(byId.get(e.to).name)} with the same answer.</p>`);
  h.push(reductionBody(e));
  const chain = chainTo(e.from);
  if (chain.length) h.push(`<h3>How ${esc(byId.get(e.from).name)} gets its hardness</h3>${chainHTML(chain)}`);
  if (e.refs && e.refs.length) h.push(`<h3>Sources</h3><ol class="refs">${refList(e.refs)}</ol>`);
  return h.join('');
}

function impliedPanel(id) {
  const imp = impliedById.get(id);
  const a = byId.get(imp.from), b = byId.get(imp.to);
  const h = [];
  h.push(`<div class="chips"><span class="chip">implied reduction</span><span class="chip">${imp.path.length} steps</span></div>`);
  h.push(`<h2>${esc(a.name)} &#8669; ${esc(b.name)}</h2>`);
  h.push(tab === 'p'
    ? `<p>No single published reduction between these two is drawn. Composing the reductions along the path usually gives one, since fine-grained reductions compose when the running times line up, though the savings in the exponent can shrink at each step.</p>`
    : `<p>No single published reduction between these two is drawn. Composing the reductions along the path gives one, since a composition of polynomial-time maps is again polynomial-time.</p>`);
  h.push(chainHTML(imp.path));
  h.push(`<h3>The steps</h3>`);
  h.push(imp.path.map(e => `<details class="red"><summary><span class="red-head">${dot(e.from)} ${esc(byId.get(e.from).name)} <span class="from">&rarr;</span> ${esc(byId.get(e.to).name)}</span><span class="red-sub">${esc(e.title || '')}</span></summary><div class="red-body">${reductionBody(e, false)}</div></details>`).join(''));
  return h.join('');
}

// The 2026 views: how the refutations spread through the map, one paper at a
// time or all of them together.
function pathToSolved(id) {                    // arrows from id to something the view's papers solve
  const prev = bfs(id);
  let best = null;
  for (const s of VIEW.solved) if (prev.has(s) && (!best || pathFrom(prev, s).length < best.length)) best = pathFrom(prev, s);
  return best || [];
}
const andList = arr => arr.length < 2 ? arr.join('') : `${arr.slice(0, -1).join(', ')} and ${arr[arr.length - 1]}`;
const byPapers = id => VIEW.papers.length > 1 ? ` (${papersFor(id).map(p => esc(p.label)).join(' and ')})` : '';
// Keep only the hypotheses nearest the problem: drop one that implies another on the list.
function nearest(ids) {
  return ids.filter(a => !ids.some(b => b !== a && bfs(a).has(b)));
}
function statusCard(id, st) {
  const n = byId.get(id);
  const papersText = andList(papersFor(id).map(p => esc(p.label)));
  let body;
  if (st === 'solved') body = `${n.hypothesis ? 'Refuted directly by the' : 'Solved faster directly by the'} ${papersText} paper.`;
  else if (st === 'refuted' || st === 'faster') {
    body = `${st === 'refuted' ? 'Refuted through' : 'Gets a truly faster algorithm from'} the ${papersText} paper. It reduces to a problem the paper solves, so the new algorithm runs back along these arrows:${chainHTML(pathToSolved(id))}`;
  } else {
    const { gone, left } = VIEW.why.get(id);
    const goneRoots = gone.filter(h => isRoot(h));
    const goneIds = nearest(goneRoots.length ? goneRoots : gone);
    const goneText = andList(goneIds.map(h => nlink(h) + byPapers(h)));
    const leftIds = nearest(left);
    const leftText = andList(leftIds.map(h => nlink(h)));
    if (st === 'lost') body = `Its lower bound came only from ${goneText}, now refuted. No faster algorithm follows, since reductions carry algorithms only backwards, so its complexity is open again.`;
    else if (n.hypothesis) body = `${goneText} implied it and fell, but this hypothesis did not${leftIds.length ? `, and ${leftText} still ${leftIds.length > 1 ? 'imply' : 'implies'} it` : ''}.`;
    else body = `It loses the ${goneIds.length > 1 ? 'bounds' : 'bound'} from ${goneText}, but keeps its bound under ${leftText}, which still ${leftIds.length > 1 ? 'stand' : 'stands'}.`;
  }
  return `<div class="status-card" style="border-color:${STATUS_COLORS[st] || 'var(--line)'}"><b>2026:</b> ${body} <button class="nlink" data-paper="1">${VIEW.papers.length > 1 ? 'About the papers' : 'About the paper'}</button></div>`;
}
const viewName = key => key === 'all' ? 'All' : papers.find(p => p.key === key).label;
function paperPanel() {
  const multi = VIEW.papers.length > 1;
  const st = id => VIEW.st.get(id);
  const refuted = nodes.filter(n => st(n.id) === 'refuted' || (st(n.id) === 'solved' && n.hypothesis));
  const faster = nodes.filter(n => st(n.id) === 'faster' || (st(n.id) === 'solved' && !n.hypothesis));
  const lost = nodes.filter(n => st(n.id) === 'lost'), kept = nodes.filter(n => st(n.id) === 'kept');
  const standing = nodes.filter(n => n.hypothesis && !VIEW.fast.has(n.id));
  const list = (arr, tag) => arr.map(n => `<li>${dot(n.id)}${nlink(n.id)}${tag ? `<span class="by">${byPapers(n.id)}</span>` : ''}</li>`).join('');
  const h = [];
  h.push(`<div class="view-tabs" role="tablist">${[...VIEWS.keys()].map(k =>
    `<button type="button" role="tab" data-view="${k}" class="${k === VIEW.key ? 'on' : ''}" aria-selected="${k === VIEW.key}">${esc(viewName(k))}</button>`).join('')}</div>`);
  if (multi) {
    h.push(`<h2>What the 2026 papers changed</h2>`);
    for (const p of VIEW.papers) h.push(`<p><button class="nlink" data-view="${p.key}">${esc(p.label)}.</button> ${esc(p.blurb)}</p>`);
    h.push(`<p>${esc(together.text)}</p>`);
  } else {
    const p = VIEW.papers[0];
    h.push(`<div class="chips"><span class="chip">preprint</span><span class="chip">${esc(p.date)}</span></div>`);
    h.push(`<h2>${esc(p.label)}: ${esc(p.short)}</h2>`);
    h.push(`<p class="full"><a href="${p.url}" target="_blank" rel="noopener">${esc(p.title)}</a>, by ${esc(p.authors)}.</p>`);
    for (const para of p.intro) h.push(`<p>${esc(para)}</p>`);
    h.push(`<p class="meta">${esc(p.meta)}</p>`);
  }
  const arrows = VIEW.papers.find(p => p.arrows);
  if (arrows) h.push(`<h3>Why the direction of an arrow matters</h3><p>${esc(arrows.arrows)}</p>`);
  if (refuted.length) h.push(`<h3>Hypotheses refuted (${refuted.length})</h3><ul class="plain">${list(refuted, true)}</ul>`);
  if (faster.length) h.push(`<h3>Faster algorithms (${faster.length})</h3><ul class="plain cols">${list(faster)}</ul>`);
  else h.push(`<h3>Faster algorithms</h3><p>None on this map.</p>`);
  if (lost.length) h.push(`<h3>Lower bounds lost (${lost.length})</h3><ul class="plain cols">${list(lost)}</ul>`);
  if (kept.length) h.push(`<h3>Still hard under another hypothesis (${kept.length})</h3><ul class="plain cols">${list(kept)}</ul>`);
  h.push(`<h3>${multi ? 'Still standing' : 'Not touched by this paper'}</h3><p>${standing.map(n => nlink(n.id)).join(', ')}, and everything that rests on them. ${esc(multi ? together.standing : VIEW.papers[0].standing)}</p>`);
  h.push(`<h3>${multi ? 'Sources' : 'Source'}</h3><ol class="refs">${refList(VIEW.papers.map(p => p.ref))}</ol>`);
  return h.join('');
}

function renderPanel() {
  if (!sel) return;
  const html = sel.type === 'node' ? nodePanel(sel.id) : sel.type === 'edge' ? edgePanel(sel.id)
    : sel.type === 'paper' ? paperPanel() : impliedPanel(sel.id);
  panelBody.innerHTML = html;
  math(panelBody);
  panel.hidden = false;
  panel.scrollTop = 0;
  document.body.classList.add('panel-open');
  updateViewOffset(false);
}
function closePanel(clearSel) {
  panel.hidden = true;
  document.body.classList.remove('panel-open');
  if (clearSel && sel && sel.type !== 'cat') {
    if (sel.type === 'paper') setOverlay(false);
    sel = null; applyHighlight(); history.replaceState(null, '', hashFor(null) || location.pathname + location.search);
  }
  updateViewOffset(false);
}
panelBody.addEventListener('click', ev => {
  const t = ev.target.closest('[data-node],[data-edge],[data-implied],[data-paper],[data-view]');
  if (!t) return;
  ev.preventDefault();
  if (t.dataset.view) { setOverlay(true, t.dataset.view); panelBody.scrollTop = 0; return; }
  if (t.dataset.paper) { setOverlay(true); return; }
  if (t.dataset.node) select({ type: 'node', id: t.dataset.node }, true);
  else if (t.dataset.edge) select({ type: 'edge', id: t.dataset.edge }, true);
  else select({ type: 'implied', id: t.dataset.implied }, true);
});
document.getElementById('panel-close').addEventListener('click', () => select(null));

// ---------------------------------------------------------------- picking
const raycaster = new THREE.Raycaster();
raycaster.params.Line2 = { threshold: 5 };
const pointer = new THREE.Vector2();
let pointerDirty = false, pointerClient = null, hoverFromLabel = false;
const tooltip = document.getElementById('tooltip');

function pick(clientX, clientY) {
  pointer.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hitN = raycaster.intersectObjects(nodeMeshes, false).find(h => !nodeObj.get(h.object.userData.id).dim || !sel);
  if (hitN) return hitN.object.userData;
  const hitE = raycaster.intersectObjects(edgeLines, false).find(h => h.object.material.opacity > 0.3);
  return hitE ? hitE.object.userData : null;
}

function setHover(target, client) {
  hoverTarget = target;
  hoverFromLabel = !!target && !client;
  stage.style.cursor = target ? 'pointer' : '';
  for (const [id, o] of nodeObj) o.div.classList.toggle('hot', !!target && target.kind === 'node' && target.id === id);
  if (!target || !client) { tooltip.hidden = true; return; }
  let html;
  if (target.kind === 'node') {
    const n = byId.get(target.id);
    html = `${esc(n.name)}<span class="sub">${esc(n.full || '')}</span>`;
  } else {
    const e = edgeById.get(target.id);
    html = `${esc(byId.get(e.from).name)} &rarr; ${esc(byId.get(e.to).name)}<span class="sub">${esc(e.title || '')}</span>`;
  }
  tooltip.innerHTML = html;
  math(tooltip);
  tooltip.hidden = false;
  const x = Math.min(client.x + 14, window.innerWidth - tooltip.offsetWidth - 8);
  const y = Math.min(client.y + 16, window.innerHeight - tooltip.offsetHeight - 8);
  tooltip.style.left = x + 'px';
  tooltip.style.top = y + 'px';
}

let down = null;
stage.addEventListener('pointerdown', ev => { down = { x: ev.clientX, y: ev.clientY, t: performance.now() }; });
stage.addEventListener('pointermove', ev => {
  if (ev.pointerType === 'mouse') { pointerClient = { x: ev.clientX, y: ev.clientY }; pointerDirty = true; }
});
stage.addEventListener('pointerleave', () => { pointerClient = null; if (!hoverFromLabel) setHover(null, null); });
stage.addEventListener('pointerup', ev => {
  if (!down) return;
  const moved = Math.hypot(ev.clientX - down.x, ev.clientY - down.y);
  const quick = performance.now() - down.t < 600;
  down = null;
  if (moved > 6 || !quick) return;
  if (ev.target.closest && ev.target.closest('.label')) return;
  const hit = pick(ev.clientX, ev.clientY);
  if (hit) select({ type: hit.kind, id: hit.id }, true);
  else if (sel) select(null);
});
controls.addEventListener('start', () => { controls.autoRotate = false; tween = null; });

// --------------------------------------------------------------- controls
const search = document.getElementById('search');
const results = document.getElementById('search-results');
let resultIds = [], active = 0;
function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
function runSearch() {
  const q = norm(search.value);
  if (!q) { results.hidden = true; return; }
  const scored = [];
  for (const [key, c] of Object.entries(CTX)) {   // search both maps; the other tab's hits say which
    for (const n of c.nodes) {
      const hay = [n.name, n.full, n.gj, n.karp ? 'karp ' + n.karp : ''].map(norm);
      let score = -1;
      if (hay[0].startsWith(q)) score = 3;
      else if (hay.some(s => s.startsWith(q))) score = 2;
      else if (hay.some(s => s.includes(q))) score = 1;
      if (score >= 0) scored.push([score + (key === tab ? 0.5 : 0), key, n]);
    }
  }
  scored.sort((a, b) => b[0] - a[0] || a[2].name.localeCompare(b[2].name));
  resultIds = scored.slice(0, 9).map(s => [s[1], s[2].id]);
  active = 0;
  results.innerHTML = resultIds.length ? resultIds.map(([key, id], i) => {
    const c = CTX[key], n = c.nodes.find(x => x.id === id);
    const where = key === tab ? (n.gj || '') : TABS[key].short + ' tab';
    return `<li data-key="${key}" data-id="${id}" class="${i === 0 ? 'active' : ''}" role="option"><span class="dot" style="background:${c.categories[n.cat].color}"></span>${esc(n.name)}<span class="sub">${esc(where)}</span></li>`;
  }).join('') : '<li class="empty">No match</li>';
  results.hidden = false;
}
search.addEventListener('input', runSearch);
search.addEventListener('keydown', ev => {
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
    if (!resultIds.length) return;
    active = (active + (ev.key === 'ArrowDown' ? 1 : resultIds.length - 1)) % resultIds.length;
    [...results.children].forEach((li, i) => li.classList.toggle('active', i === active));
    ev.preventDefault();
  } else if (ev.key === 'Enter' && resultIds.length) {
    choose(...resultIds[active]);
  } else if (ev.key === 'Escape') {
    search.value = ''; results.hidden = true; search.blur();
  }
});
results.addEventListener('pointerdown', ev => {
  const li = ev.target.closest('li[data-id]');
  if (li) { ev.preventDefault(); choose(li.dataset.key, li.dataset.id); }
});
search.addEventListener('blur', () => setTimeout(() => { results.hidden = true; }, 120));
function choose(key, id) {
  search.value = '';
  results.hidden = true;
  search.blur();
  if (key !== tab) switchTab(key, false);
  select({ type: 'node', id }, true);
}

const btnImplied = document.getElementById('btn-implied');
btnImplied.addEventListener('click', () => {
  showImplied = !showImplied;
  btnImplied.classList.toggle('on', showImplied);
  btnImplied.setAttribute('aria-pressed', String(showImplied));
  applyHighlight();
});
const btnLabels = document.getElementById('btn-labels');
btnLabels.addEventListener('click', () => {
  const on = document.body.classList.toggle('no-labels');
  btnLabels.classList.toggle('on', !on);
  btnLabels.setAttribute('aria-pressed', String(!on));
});

const about = document.getElementById('about');
const aboutMaps = document.getElementById('about-maps');
function openAbout() {                         // the current tab's section first and open, the others folded
  const order = [tab, ...Object.keys(TABS).filter(k => k !== tab)];
  for (const key of order) {
    const d = aboutMaps.querySelector(`details[data-map="${key}"]`);
    if (!d) continue;
    d.open = key === tab;
    aboutMaps.append(d);
  }
  about.hidden = false;
  about.querySelector('.about-card').scrollTop = 0;
}
document.getElementById('btn-about').addEventListener('click', openAbout);
document.getElementById('about-close').addEventListener('click', () => { about.hidden = true; });
about.addEventListener('click', ev => { if (ev.target === about) about.hidden = true; });

const legend = document.getElementById('legend');
document.getElementById('legend-toggle').addEventListener('click', () => {
  const open = legend.classList.toggle('open');
  document.getElementById('legend-toggle').setAttribute('aria-expanded', String(open));
});
const legendCats = document.getElementById('legend-cats');
function renderLegend() {
  if (overlay) {
    legendCats.innerHTML = `<li class="static view">2026: ${VIEW.key === 'all' ? 'all papers' : esc(viewName(VIEW.key))}</li>` + ['solved', 'refuted', 'faster', 'lost', 'kept', 'none'].map(st => {
      const count = st === 'none' ? nodes.filter(n => !STATUS.has(n.id)).length : nodes.filter(n => STATUS.get(n.id) === st).length;
      if (!count) return '';
      const color = STATUS_COLORS[st] || (st === 'kept' ? 'var(--muted)' : 'var(--faint)');
      return `<li class="static"><span class="dot" style="background:${color}"></span>${STATUS_TEXT[st]} <span style="color:var(--faint)">${count}</span></li>`;
    }).join('');
    return;
  }
  legendCats.innerHTML = CAT_ORDER.map(c => {
    const count = nodes.filter(n => n.cat === c).length;
    return `<li data-cat="${c}"><span class="dot" style="background:${categories[c].color}"></span>${esc(categories[c].name)} <span style="color:var(--faint)">${count}</span></li>`;
  }).join('');
}
legendCats.addEventListener('click', ev => {
  const li = ev.target.closest('li[data-cat]');
  if (!li) return;
  const same = sel && sel.type === 'cat' && sel.id === li.dataset.cat;
  select(same ? null : { type: 'cat', id: li.dataset.cat });
});

// ------------------------------------------------------------------ tabs
const tabButtons = document.querySelectorAll('#tabs button');
function switchTab(key, animate = true) {
  if (!CTX[key]) return;
  if (tab && CTX[tab]) {
    if (impliedSel) { impliedSel.parent.remove(impliedSel); impliedSel = null; }
    sel = null;
    overlay = false;
    applyHighlight();
    showGroup(tab, false);
  }
  restore(CTX[key]);
  showGroup(key, true);
  for (const b of tabButtons) {
    const on = b.dataset.tab === key;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', String(on));
  }
  document.getElementById('tagline-text').textContent = TABS[key].tagline;
  btn2026.hidden = !papers.length;
  btn2026.classList.remove('on');
  btn2026.setAttribute('aria-pressed', 'false');
  document.getElementById('counts').textContent = `${nodes.length} problems, ${edges.length} reductions, ${implied.length} implied.`;
  renderLegend();
  closePanel(false);
  setHover(null, null);
  sel = null;
  applyHighlight();
  if (animate) goHome();
  else { const home = homeView(); controls.target.copy(home.target); camera.position.copy(home.pos); }
  const hash = hashFor(null);
  if (location.hash !== hash) history.replaceState(null, '', hash || location.pathname + location.search);
}
for (const b of tabButtons) b.addEventListener('click', () => { if (b.dataset.tab !== tab) switchTab(b.dataset.tab); });

// The 2026 button (P map only): color every problem by what the 2026 papers did
// to it, and explain them in the panel, which has a tab for each paper and one
// for all of them.
const btn2026 = document.getElementById('btn-2026');
function setOverlay(on, key) {
  overlay = on;
  if (key && VIEWS.has(key)) paperView = key;
  VIEW = VIEWS.get(on && VIEWS.has(paperView) ? paperView : nowKey()) || null;
  STATUS = VIEW ? VIEW.st : new Map();
  btn2026.classList.toggle('on', on);
  btn2026.setAttribute('aria-pressed', String(on));
  document.body.classList.toggle('overlay-2026', on);
  renderLegend();
  if (on) select({ type: 'paper' }, false);
  else { if (sel && sel.type === 'paper') { sel = null; closePanel(false); } applyHighlight(); }
}
btn2026.addEventListener('click', () => setOverlay(!overlay));

window.addEventListener('keydown', ev => {
  if (ev.key === 'Escape') {
    if (!about.hidden) about.hidden = true;
    else if (sel) select(null);
    else goHome();                             // nothing selected: glide back to the starting view
  } else if (ev.key === '/' && document.activeElement !== search) {
    ev.preventDefault();
    search.focus();
  }
});

// The logo and title work like Ballpark's: back to the start, selection cleared.
document.getElementById('home-btn').addEventListener('click', () => {
  if (sel) select(null);
  goHome();
});

// WASD flight: W/S along the view, A/D sideways, Q/E down and up, Shift for
// speed. Keys go by physical position (ev.code), so other layouts get the
// same cluster. The orbit pivot moves with the camera, so dragging still turns
// around the point ahead.
const FLY_KEYS = { KeyW: 'fwd', KeyS: 'back', KeyA: 'left', KeyD: 'right', KeyE: 'up', KeyQ: 'down' };
const FLY_SPEED = 120;                         // world units per second
const held = new Set();
let flyFast = false;
const typing = () => {
  const a = document.activeElement;
  return !!a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable);
};
window.addEventListener('keydown', ev => {
  flyFast = ev.shiftKey;
  const k = FLY_KEYS[ev.code];
  if (!k || ev.ctrlKey || ev.metaKey || ev.altKey || typing() || !about.hidden) return;
  ev.preventDefault();
  held.add(k);
  controls.autoRotate = false;
  tween = null;
});
window.addEventListener('keyup', ev => {
  flyFast = ev.shiftKey;
  const k = FLY_KEYS[ev.code];
  if (k) held.delete(k);
});
window.addEventListener('blur', () => held.clear());
const flyF = new THREE.Vector3(), flyR = new THREE.Vector3(), flyMove = new THREE.Vector3();
function fly(dt) {
  if (!held.size) return;
  flyF.subVectors(controls.target, camera.position).normalize();
  flyR.crossVectors(flyF, camera.up).normalize();
  flyMove.set(0, 0, 0);
  if (held.has('fwd')) flyMove.add(flyF);
  if (held.has('back')) flyMove.sub(flyF);
  if (held.has('right')) flyMove.add(flyR);
  if (held.has('left')) flyMove.sub(flyR);
  if (held.has('up')) flyMove.y += 1;
  if (held.has('down')) flyMove.y -= 1;
  if (flyMove.lengthSq() === 0) return;
  flyMove.normalize().multiplyScalar(FLY_SPEED * (flyFast ? 3 : 1) * dt);
  camera.position.add(flyMove);
  controls.target.add(flyMove);
}

// the verification summary, one per map
function checkSummary(key) {
  const es = CTX[key].edges;
  const names = new Set(es.flatMap(e => [].concat(e.check || [])));
  const checked = es.filter(e => [].concat(e.check || []).length && [].concat(e.check).every(n => CHECKS[n] && CHECKS[n].ok));
  const instances = [...names].reduce((s, n) => s + (CHECKS[n] && (CHECKS[n].kind === 'random' || CHECKS[n].kind === 'function') ? CHECKS[n].trials : 0), 0);
  return { checked: checked.length, total: es.length, instances };
}
const HOW = {
  np: 'solves both sides by brute force. The clause and crossover gadgets are checked on every case',
  pspace: 'solves both sides exactly, searching the whole game tree for games. The Rush Hour gadgets are checked on every reachable position',
  p: 'solves both sides by brute force, or for problems with a numeric or list answer compares the answer computed directly with the one computed through the reduction. The edit distance gadgets are checked on every case',
};
for (const key of Object.keys(CTX)) {
  const el = document.getElementById(`about-checks-${key}`);
  if (!el) continue;
  const c = checkSummary(key);
  el.innerHTML = Object.keys(CHECKS).length
    ? `${c.checked} of the ${c.total} reductions on this map are tested by a program: it runs each construction on random small instances (${c.instances.toLocaleString()} in all) and ${HOW[key]}. The other arrows are special cases or are summarized from the papers, and each one says which.`
    : `Machine-check results (js/checks.js) are missing; run <code>python -B tools/verify_reductions.py</code>.`;
}

// ------------------------------------------------------------------- deep links
function fromHash() {
  const raw = decodeURIComponent(location.hash.slice(1));
  let key = 'np', id = raw;
  const m = raw.match(/^(np|pspace|p)(?:\/(.*))?$/);
  if (m && CTX[m[1]]) { key = m[1]; id = m[2] || ''; }
  if (key !== tab) switchTab(key, false);
  if (!id) { if (sel) select(null); return; }
  if (/^2026(\/|$)/.test(id) && papers.length) {    // old names: both = all, anthropic = av
    const k = { both: nowKey(), anthropic: 'av' }[id.split('/')[1]] || id.split('/')[1] || nowKey();
    setOverlay(true, k);
    return;
  }
  if (byId.has(id)) select({ type: 'node', id }, true);
  else if (edgeById.has(id)) select({ type: 'edge', id }, true);
  else if (impliedById.has(id)) select({ type: 'implied', id }, true);
}
window.addEventListener('hashchange', fromHash);

// ------------------------------------------------------------------ loop
window.addEventListener('resize', resize);
for (const key of Object.keys(CTX)) showGroup(key, false);
tab = null;                                    // no tab showing yet; fromHash picks one
resize();
fromHash();

const clock = new THREE.Clock();
const tmp = new THREE.Vector3();
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

// Phone labels: place them greedily in order of importance (the selection, the
// roots, what the selection lights up, then by number of reductions), skipping
// any label that would overlap one already placed. Returns the ids to show.
const labelPt = new THREE.Vector3();
function declutter() {
  const W = window.innerWidth, H = window.innerHeight;
  const deg = id => outE.get(id).length + inE.get(id).length;
  const prio = id => (sel && sel.type === 'node' && sel.id === id ? 4000 : 0) + (isRoot(id) ? 2000 : 0)
    + (sel && !nodeObj.get(id).dim ? 1000 : 0) + deg(id);
  const placed = [], shown = new Set();
  for (const id of nodes.map(n => n.id).sort((a, b) => prio(b) - prio(a))) {
    const o = nodeObj.get(id);
    if (o.dim) continue;
    if (!o.size && o.div.isConnected && o.div.offsetWidth) o.size = [o.div.offsetWidth, o.div.offsetHeight];
    const [w, h] = o.size || [o.div.textContent.length * 6 + 8, 14];
    o.label.getWorldPosition(labelPt).project(camera);
    if (labelPt.z > 1) continue;
    const x = (labelPt.x + 1) / 2 * W, y = (1 - labelPt.y) / 2 * H;
    const r = [x - w / 2 - 3, y - h / 2 - 2, x + w / 2 + 3, y + h / 2 + 2];
    if (placed.some(q => r[0] < q[2] && q[0] < r[2] && r[1] < q[3] && q[1] < r[3])) continue;
    placed.push(r);
    shown.add(id);
  }
  return shown;
}

function stepFlows(layer, time) {
  const arr = layer.pts.geometry.getAttribute('position');
  layer.flows.forEach((f, i) => {
    const u = (((f.phase + time * f.speed) % 1) + 1) % 1;
    const t = f.edge.t0 + (f.edge.t1 - f.edge.t0) * u;
    f.edge.curve.getPoint(t, tmp);
    arr.setXYZ(i, tmp.x, tmp.y, tmp.z);
  });
  arr.needsUpdate = true;
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;
  if (tween) {
    tween.t += dt / tween.dur;
    const k = ease(Math.min(tween.t, 1));
    controls.target.lerpVectors(tween.fromTarget, tween.toTarget, k);
    camera.position.lerpVectors(tween.fromPos, tween.toPos, k);
    if (tween.t >= 1) tween = null;
  }
  if (Math.abs(view.panelX - view.targetX) > 0.5 || Math.abs(view.panelY - view.targetY) > 0.5) {
    view.panelX += (view.targetX - view.panelX) * 0.15;
    view.panelY += (view.targetY - view.panelY) * 0.15;
    camera.setViewOffset(window.innerWidth, window.innerHeight, view.panelX, view.panelY, window.innerWidth, window.innerHeight);
    camera.updateProjectionMatrix();
  }
  fly(dt);
  controls.update();

  if (pointerDirty && pointerClient) {
    pointerDirty = false;
    const hit = pick(pointerClient.x, pointerClient.y);
    const same = hit && hoverTarget && hit.kind === hoverTarget.kind && hit.id === hoverTarget.id;
    if (!same) setHover(hit, hit ? pointerClient : null);
    else if (hit) setHover(hit, pointerClient);
  }

  // labels fade with distance and when dimmed; on phones they are also
  // decluttered, so overlapping labels give way to more important ones
  const shown = window.innerWidth <= 760 ? declutter() : null;
  for (const [id, o] of nodeObj) {
    const d = camera.position.distanceTo(o.group.position);
    let a = Math.max(0.3, Math.min(1, 1.35 - d / 520));
    if (o.dim) a = 0.12;
    if (isRoot(id)) a = Math.max(a, 0.9);
    if (shown && !shown.has(id)) a = 0;
    const s = a.toFixed(2);
    if (o.div.style.opacity !== s) {
      o.div.style.opacity = s;
      o.div.style.pointerEvents = a === 0 ? 'none' : '';
    }
  }
  const pulse = 0.5 + 0.08 * Math.sin(time * 1.6);
  for (const id of ROOTS) { const o = nodeObj.get(id); o.halo.material.opacity = o.dim ? 0.08 : pulse; }

  stepFlows(ambient, time);
  stepFlows(hot, time);
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}
animate();
