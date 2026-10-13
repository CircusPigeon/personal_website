// Hardness: 3D maps of hard problems and the reductions between them, one tab
// for NP-hardness (rooted at SAT) and one for PSPACE-hardness (rooted at TQBF).
// Data comes from js/data.js (window.HARDNESS), js/data_pspace.js
// (window.HARDNESS_PSPACE) and js/checks.js (window.HARDNESS_CHECKS, written by
// tools/verify_reductions.py).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';

const DATASETS = { np: window.HARDNESS, pspace: window.HARDNESS_PSPACE };
const TABS = {
  np: { tagline: 'How NP-hardness spreads out from SAT.', short: 'NP' },
  pspace: { tagline: 'How PSPACE-hardness spreads out from TQBF.', short: 'PSPACE' },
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
};

// --------------------------------------------------------------- per-graph state
// One context per tab; switchTab() copies a context into these variables, so the
// rest of the code always works on the graph that is showing.
let tab, categories, nodes, edges, CAT_ORDER, ROOT, byId, edgeById, outE, inE, parentEdge;
let implied, impliedById, pos, nodeObj, edgeObj, edgeLines, nodeMeshes, impliedAll, ambient, hot, sphere, center, group;
const CTX = {};
function snapshot() {
  return { tab, categories, nodes, edges, CAT_ORDER, ROOT, byId, edgeById, outE, inE, parentEdge, implied, impliedById,
    pos, nodeObj, edgeObj, edgeLines, nodeMeshes, impliedAll, ambient, hot, sphere, center, group };
}
function restore(c) {
  ({ tab, categories, nodes, edges, CAT_ORDER, ROOT, byId, edgeById, outE, inE, parentEdge, implied, impliedById,
    pos, nodeObj, edgeObj, edgeLines, nodeMeshes, impliedAll, ambient, hot, sphere, center, group } = c);
}

// ------------------------------------------------------------------ graph
function prepareGraph(key, data) {
  tab = key;
  ({ categories, nodes, edges } = data);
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
  const roots = nodes.filter(n => !parentEdge.has(n.id));
  if (roots.length !== 1) console.warn(key, 'expected one root, found', roots.map(n => n.id));
  ROOT = roots[0].id;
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
  layout();
}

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
  const depth = new Map([[ROOT, 0]]);
  pos = new Map();
  const kids = new Map(nodes.map(n => [n.id, []]));
  for (const e of edges) if (e.primary) kids.get(e.from).push(e.to);
  const leaves = new Map();
  const countLeaves = id => {
    const k = kids.get(id);
    const c = k.length ? k.reduce((s, c2) => s + countLeaves(c2), 0) : 1;
    leaves.set(id, c);
    return c;
  };
  countLeaves(ROOT);
  for (const list of kids.values()) {
    list.sort((a, b) => CAT_ORDER.indexOf(byId.get(a).cat) - CAT_ORDER.indexOf(byId.get(b).cat)
      || leaves.get(b) - leaves.get(a) || a.localeCompare(b));
  }
  const ang = new Map();
  const place = (id, a0, a1, d) => {
    ang.set(id, (a0 + a1) / 2);
    depth.set(id, d);
    let a = a0;
    for (const c of kids.get(id)) {
      const span = (a1 - a0) * leaves.get(c) / leaves.get(id);
      place(c, a, a + span, d + 1);
      a += span;
    }
  };
  place(ROOT, 0, Math.PI * 2, 0);
  const maxD = Math.max(...depth.values());
  // each level is a ring whose circumference fits its problems
  const perLevel = new Map();
  for (const d of depth.values()) perLevel.set(d, (perLevel.get(d) || 0) + 1);
  const ringR = d => d === 0 ? 0 : Math.max(MIN_RING, perLevel.get(d) * SPACING / (2 * Math.PI));
  const P = nodes.map(n => {
    const d = depth.get(n.id) ?? maxD, a = ang.get(n.id) ?? 0;
    return { id: n.id, d, x: Math.cos(a) * ringR(d), z: Math.sin(a) * ringR(d), y: (maxD / 2 - d) * LEVEL_H };
  });
  const idx = new Map(P.map((p, i) => [p.id, i]));
  const springs = edges.map(e => [idx.get(e.from), idx.get(e.to), e.primary ? 0.012 : 0.004]);
  const ITER = 600;
  for (let it = 0; it < ITER; it++) {
    const cool = 1 - it / ITER;
    const F = P.map(() => [0, 0]);
    for (let i = 0; i < P.length; i++) {
      for (let j = i + 1; j < P.length; j++) {
        const dx = P[i].x - P[j].x, dz = P[i].z - P[j].z, dy = (P[i].y - P[j].y) / LEVEL_H;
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
      if (p.id === ROOT) continue;
      const r = Math.hypot(p.x, p.z) + 1e-6, target = ringR(p.d);
      F[i][0] += 0.02 * (target - r) * p.x / r;
      F[i][1] += 0.02 * (target - r) * p.z / r;
      const step = 2.2 * cool + 0.05;
      p.x += Math.max(-step, Math.min(step, F[i][0]));
      p.z += Math.max(-step, Math.min(step, F[i][1]));
    }
  }
  for (const p of P) pos.set(p.id, new THREE.Vector3(p.x, p.y, p.z));
  const bbox = new THREE.Box3();
  for (const p of pos.values()) bbox.expandByPoint(p);
  center = bbox.getCenter(new THREE.Vector3());
  sphere = new THREE.Sphere();
  bbox.getBoundingSphere(sphere);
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
  const rootGlow = new THREE.PointLight(categories[byId.get(ROOT).cat].color, 2.2, 260, 1.2);
  rootGlow.position.copy(pos.get(ROOT));
  group.add(rootGlow);

  nodeObj = new Map();
  nodeMeshes = [];
  for (const n of nodes) {
    const deg = outE.get(n.id).length + inE.get(n.id).length;
    const r = n.id === ROOT ? 6.5 : 2.5 + 0.38 * Math.sqrt(deg);
    const color = catColor(n.id);
    const g = new THREE.Group();
    g.position.copy(pos.get(n.id));
    const mat = new THREE.MeshStandardMaterial({
      color, emissive: color, emissiveIntensity: n.id === ROOT ? 0.8 : 0.35,
      roughness: 0.45, metalness: 0.1, transparent: true,
    });
    const mesh = new THREE.Mesh(sphereGeo, mat);
    mesh.scale.setScalar(r);
    mesh.userData = { kind: 'node', id: n.id };
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: GLOW, color, transparent: true, opacity: n.id === ROOT ? 0.55 : 0.22,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    halo.scale.setScalar(r * (n.id === ROOT ? 5.5 : 5));
    const div = document.createElement('div');
    div.className = 'label' + (n.id === ROOT ? ' root' : '');
    div.textContent = n.name;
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
function homeView() {                          // fit the bounding sphere for the current aspect
  const vfov = THREE.MathUtils.degToRad(camera.fov);
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
  // on portrait screens let the rings run off the sides a little rather than shrink everything
  const dist = sphere.radius / Math.sin(Math.min(vfov, hfov) / 2) * (camera.aspect < 1 ? 0.72 : 0.92);
  const dir = new THREE.Vector3(0, 0.62, 1).normalize();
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

function highlightSets() {
  const hotNodes = new Set(), hotEdges = new Set(), hotImplied = [];
  if (!sel) return null;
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
      for (let k = 0; k < 2; k++) flows.push({ edge: edgeObj.get(id), phase: (i * 0.37 + k * 0.5) % 1, speed: 0.22, color: catColor(e.to) });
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
  if (!s || s.type === 'cat') return tab === 'np' ? '' : '#' + tab;
  return '#' + (tab === 'np' ? '' : tab + '/') + s.id;
}

function select(s, focus) {
  sel = s;
  controls.autoRotate = false;
  applyHighlight();
  if (!s || s.type === 'cat') {
    closePanel(!s);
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
  if (n.karp) chips.push(`<span class="chip" title="Number in Karp's 1972 list of 21">Karp #${n.karp}</span>`);
  const h = [];
  h.push(`<div class="chips">${chips.join('')}</div>`);
  h.push(`<h2>${esc(n.name)}</h2>`);
  if (n.full && n.full !== n.name) h.push(`<p class="full">${esc(n.full)}</p>`);
  if (n.play) h.push(`<p class="play"><a href="${esc(n.play.url)}">${esc(n.play.text)} &rarr;</a></p>`);
  h.push(`<dl class="def"><dt>Instance</dt><dd>${esc(n.instance)}</dd><dt>Question</dt><dd>${esc(n.question)}</dd>${n.cert ? `<dt>${tab === 'np' ? 'Certificate (in NP)' : 'Membership'}</dt><dd>${esc(n.cert)}</dd>` : ''}</dl>`);

  if (n.proof) {
    h.push(`<h3>${esc(n.proof.title)}</h3><ol>${n.proof.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`);
    h.push(`<p class="meta">Source: ${refShort(n.proof.refs)}</p>`);
  }
  const ins = inE.get(id);
  if (ins.length) {
    h.push(`<h3>Why it is ${TABS[tab].short}-hard</h3>`);
    const chain = chainTo(id);
    if (chain.length > 1) h.push(`<h4>Canonical chain from ${esc(byId.get(ROOT).name)}</h4>${chainHTML(chain)}`);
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
  h.push(`<p class="meta">${nlink(e.from)} &le;<sub>p</sub> ${nlink(e.to)}: every instance of ${esc(byId.get(e.from).name)} maps to an instance of ${esc(byId.get(e.to).name)} with the same answer.</p>`);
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
  h.push(`<p>No single published reduction between these two is drawn. Composing the reductions along the path gives one, since a composition of polynomial-time maps is again polynomial-time.</p>`);
  h.push(chainHTML(imp.path));
  h.push(`<h3>The steps</h3>`);
  h.push(imp.path.map(e => `<details class="red"><summary><span class="red-head">${dot(e.from)} ${esc(byId.get(e.from).name)} <span class="from">&rarr;</span> ${esc(byId.get(e.to).name)}</span><span class="red-sub">${esc(e.title || '')}</span></summary><div class="red-body">${reductionBody(e, false)}</div></details>`).join(''));
  return h.join('');
}

function renderPanel() {
  if (!sel) return;
  const html = sel.type === 'node' ? nodePanel(sel.id) : sel.type === 'edge' ? edgePanel(sel.id) : impliedPanel(sel.id);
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
  if (clearSel && sel && sel.type !== 'cat') { sel = null; applyHighlight(); history.replaceState(null, '', hashFor(null) || location.pathname + location.search); }
  updateViewOffset(false);
}
panelBody.addEventListener('click', ev => {
  const t = ev.target.closest('[data-node],[data-edge],[data-implied]');
  if (!t) return;
  ev.preventDefault();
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
    const where = key === tab ? (n.gj || '') : TABS[key].short + ' map';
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
document.getElementById('btn-about').addEventListener('click', () => { about.hidden = false; });
document.getElementById('about-close').addEventListener('click', () => { about.hidden = true; });
about.addEventListener('click', ev => { if (ev.target === about) about.hidden = true; });

const legend = document.getElementById('legend');
document.getElementById('legend-toggle').addEventListener('click', () => {
  const open = legend.classList.toggle('open');
  document.getElementById('legend-toggle').setAttribute('aria-expanded', String(open));
});
const legendCats = document.getElementById('legend-cats');
function renderLegend() {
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

// the verification summary (both maps)
function checkSummary(key) {
  const es = CTX[key].edges;
  const checked = es.filter(e => [].concat(e.check || []).length && [].concat(e.check).every(n => CHECKS[n] && CHECKS[n].ok));
  return { checked: checked.length, total: es.length };
}
const instances = Object.values(CHECKS).reduce((s, c) => s + (c.kind === 'random' ? c.trials : 0), 0);
{
  const np = checkSummary('np'), ps = CTX.pspace ? checkSummary('pspace') : null;
  document.getElementById('about-checks').innerHTML = Object.keys(CHECKS).length
    ? `${np.checked} of the ${np.total} NP reductions${ps ? ` and ${ps.checked} of the ${ps.total} PSPACE reductions` : ''} are tested by a program: it builds each construction on random small instances (${instances.toLocaleString()} in all, both yes and no) and solves both sides by brute force, or for games by searching the whole game tree. Gadgets are checked on every case. The other arrows are special cases or are summarized from the papers, and each one says which.`
    : `Machine-check results (js/checks.js) are missing; run <code>python -B tools/verify_reductions.py</code>.`;
}

// ------------------------------------------------------------------- deep links
function fromHash() {
  const raw = decodeURIComponent(location.hash.slice(1));
  let key = 'np', id = raw;
  const m = raw.match(/^(np|pspace)(?:\/(.*))?$/);
  if (m && CTX[m[1]]) { key = m[1]; id = m[2] || ''; }
  if (key !== tab) switchTab(key, false);
  if (!id) { if (sel) select(null); return; }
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

function stepFlows(layer, time) {
  const arr = layer.pts.geometry.getAttribute('position');
  layer.flows.forEach((f, i) => {
    const u = (f.phase + time * f.speed) % 1;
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

  // labels fade with distance and when dimmed
  for (const [id, o] of nodeObj) {
    const d = camera.position.distanceTo(o.group.position);
    let a = Math.max(0.3, Math.min(1, 1.35 - d / 520));
    if (o.dim) a = 0.12;
    if (id === ROOT) a = Math.max(a, 0.9);
    const s = a.toFixed(2);
    if (o.div.style.opacity !== s) o.div.style.opacity = s;
  }
  const pulse = 0.5 + 0.08 * Math.sin(time * 1.6);
  nodeObj.get(ROOT).halo.material.opacity = sel && nodeObj.get(ROOT).dim ? 0.08 : pulse;

  stepFlows(ambient, time);
  stepFlows(hot, time);
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}
animate();
