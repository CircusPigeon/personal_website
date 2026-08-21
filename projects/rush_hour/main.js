// Rush Hour 3D - web renderer (Three.js). Faithful port of the desktop game's
// renderer/app.py with web-friendly controls: drag to orbit, click a car to
// select, click a glowing target cell (or use arrow keys) to slide it, and
// on-screen buttons for x-ray / reset / menu.
import * as THREE from "three";
import { Board, boardFromJSON } from "./game.js";
import { colorFor } from "./colors.js";

const GAP = 0.22;            // matches CarEntity.GAP
const MOVE_TIME = 0.14;      // seconds per cell when animating a slide
const AXIS_INDEX = { x: 0, y: 1, z: 2 };

// ---- DOM ------------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const wrap = $("rh-canvas-wrap");
const elTitle = $("rh-title");
const elDiff = $("rh-diff");
const elMoves = $("rh-moves");
const elBest = $("rh-best");
const elWin = $("rh-win");
const elWinSub = $("rh-win-sub");
const menu = $("rh-menu");
const menuBlocks = $("rh-blocks");
const menuStatus = $("rh-menu-status");
const stageSlot = $("rh-stage-slot");
const hud = $("rh-hud");
const goal = $("rh-goal");
const help = $("rh-help");
const buttons = $("rh-buttons");

// ---- sound (synthesized via Web Audio; no asset files) --------------------
let actx = null;
let muted = localStorage.getItem("rh_muted") === "1";
function resumeAudio() {
  if (!actx) {
    try { actx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch (e) { actx = null; }
  }
  if (actx && actx.state === "suspended") actx.resume();
}
function tone(freq, dur, type = "sine", gain = 0.07, when = 0) {
  if (muted || !actx) return;
  const t = actx.currentTime + when;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = freq;
  o.connect(g); g.connect(actx.destination);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t); o.stop(t + dur + 0.02);
}
function sndSelect() { tone(560, 0.07, "triangle", 0.05); }
function sndMove() {
  // a soft "thunk" as a piece settles: low triangle with a quick downward sweep
  if (muted || !actx) return;
  const t = actx.currentTime;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(240, t);
  o.frequency.exponentialRampToValueAtTime(150, t + 0.1);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.1, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  o.connect(g); g.connect(actx.destination);
  o.start(t); o.stop(t + 0.16);
}
function sndWin() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, "sine", 0.08, i * 0.11)); }
function sndClick() { tone(420, 0.05, "square", 0.03); }
function toggleMute() {
  muted = !muted;
  localStorage.setItem("rh_muted", muted ? "1" : "0");
  const b = $("rh-btn-sound");
  if (b) b.textContent = muted ? "Sound: off" : "Sound: on";
  if (!muted) { resumeAudio(); sndClick(); }
}

// ---- Three.js setup -------------------------------------------------------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0e1018);

const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
wrap.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffffff, 1.0));
const dir = new THREE.DirectionalLight(0xffffff, 0.5);
dir.position.set(6, 9, 7);
scene.add(dir);
const dir2 = new THREE.DirectionalLight(0xffffff, 0.3);
dir2.position.set(-6, -3, -8);
scene.add(dir2);

// Orbit state (spherical around origin). The default view looks at the cube
// from the +x / +y / +z corner so the glowing exit (+x face) and the white
// car's starting end are both clearly in frame; reset on each puzzle open.
const DEF_RADIUS = 13, DEF_THETA = 0.92, DEF_PHI = 1.08;
let camRadius = DEF_RADIUS;
let camTheta = DEF_THETA;   // azimuth
let camPhi = DEF_PHI;       // polar (from +y)
function resetCamera() { camRadius = DEF_RADIUS; camTheta = DEF_THETA; camPhi = DEF_PHI; }
function updateCamera() {
  const r = camRadius;
  camera.position.set(
    r * Math.sin(camPhi) * Math.sin(camTheta),
    r * Math.cos(camPhi),
    r * Math.sin(camPhi) * Math.cos(camTheta)
  );
  camera.lookAt(0, 0, 0);
}

// Park the cube somewhere other than the middle of the canvas by shifting the
// frustum rather than the board.  Moving the board instead would work at the
// pivot but shear the picture either side of it, because a world-space slide
// moves near geometry further across the screen than far geometry; an off-axis
// frustum is a constant translation at every depth.
function setViewCentre(px, py, W, H) {
  if (px === 0 && py === 0) camera.clearViewOffset();
  else camera.setViewOffset(W, H, -px, -py, W, H);
}

// The outermost points anything is drawn at: the wireframe's corners, plus the
// exit halo and arrow, which stick out past the +x face.
function contentPoints() {
  const h = size / 2, pts = [];
  for (const x of [-h, h]) for (const y of [-h, h]) for (const z of [-h, h]) {
    pts.push(new THREE.Vector3(x, y, z));
  }
  const [ey, ez] = board.exitCell;
  const y0 = ey - half, z0 = ez - half;
  pts.push(new THREE.Vector3(h + 0.75, y0, z0));          // arrow tip
  for (const dy of [-0.85, 0.85]) for (const dz of [-0.85, 0.85]) {
    pts.push(new THREE.Vector3(h, y0 + dy, z0 + dz));     // outer halo
  }
  return pts;
}

// The closest the camera can sit and still keep every one of those points
// inside `rect`, at every azimuth of the idle spin.  Projects the points
// properly and bisects on distance -- treating screen size as proportional to
// world size ignores perspective, which magnifies the near bottom corner by
// nearly half again at these distances.
const FIT_STEPS = 36;

function fitRadius(rect, W, H, fill) {
  const pts = contentPoints();
  const tanHalf = Math.tan((camera.fov * Math.PI) / 360);
  const aspect = W / H;
  const wantX = (rect.width * fill) / W;
  const wantY = (rect.height * fill) / H;
  let reach = 0;
  for (const p of pts) reach = Math.max(reach, p.length());

  const u = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const spill = (r) => {
    let worst = 0;
    for (let i = 0; i < FIT_STEPS; i++) {
      const th = (i / FIT_STEPS) * Math.PI * 2;
      u.set(Math.sin(camPhi) * Math.sin(th), Math.cos(camPhi),
            Math.sin(camPhi) * Math.cos(th)).normalize();
      x.crossVectors(up, u).normalize();
      y.crossVectors(u, x);
      for (const p of pts) {
        const depth = r - p.dot(u);
        if (depth < 0.25) return Infinity;
        worst = Math.max(worst,
          Math.abs(p.dot(x)) / (depth * tanHalf * aspect) / wantX,
          Math.abs(p.dot(y)) / (depth * tanHalf) / wantY);
      }
    }
    return worst;
  };
  let lo = reach * 1.05 + 0.5, hi = lo;
  while (spill(hi) > 1 && hi < 5000) hi *= 1.6;
  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) / 2;
    if (spill(mid) > 1) lo = mid; else hi = mid;
  }
  return hi;
}

// Over 1 on the menu: the fit is worst-case over a whole turn, so at 1.0 the
// cube only just touches its slot at its widest azimuth and looks undersized at
// every other one.  Playing, it may pass behind the HUD but never off-screen.
const MENU_FILL = 1.28, PLAY_FILL = 0.94;
const MENU_SPIN = 6.0;   // degrees per second

function frameCamera() {
  if (!board) return;
  const W = wrap.clientWidth || 1, H = wrap.clientHeight || 1;
  const onMenu = menu.style.display !== "none";

  if (!onMenu) {
    // DEF_RADIUS assumes a landscape window -- it only ever checks height, so
    // in portrait the cube ran off both sides.  Take whichever is further back.
    camRadius = Math.max(DEF_RADIUS,
                         fitRadius({ width: W, height: H }, W, H, PLAY_FILL));
    setViewCentre(0, 0, W, H);
    return;
  }
  const box = stageSlot.getBoundingClientRect();
  const rect = box.width > 60 && box.height > 60
    ? box
    : { left: 0, top: H * 0.18, width: W, height: H * 0.5 };
  // MENU_FILL is over 1 so the board can spill past its slot, but on a narrow
  // portrait screen that spill would run off the edge -- so it is also fitted
  // to the whole viewport and the further of the two distances wins.
  camRadius = Math.max(fitRadius(rect, W, H, MENU_FILL),
                       fitRadius({ width: W, height: H }, W, H, 0.98));
  setViewCentre(rect.left + rect.width / 2 - W / 2,
                rect.top + rect.height / 2 - H / 2, W, H);
}

function resize() {
  const w = wrap.clientWidth, h = wrap.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  layoutGrids();          // row split depends on how many tiles fit the width
  frameCamera();          // the menu framing depends on the layout, so re-fit
}
window.addEventListener("resize", resize);

// ---- world helpers --------------------------------------------------------
let board = null;
let meta = {};
let startBoard = null;
let size = 6;
let half = 2.5;

function carCenterWorld(car) {
  const cells = car.cells();
  let cx = 0, cy = 0, cz = 0;
  for (const c of cells) { cx += c[0]; cy += c[1]; cz += c[2]; }
  const n = cells.length;
  return new THREE.Vector3(cx / n - half, cy / n - half, cz / n - half);
}

// ---- scene objects --------------------------------------------------------
const boardGroup = new THREE.Group();
scene.add(boardGroup);
let carMeshes = new Map();   // id -> mesh
let glowLayers = [];          // {mesh, baseOpacity, baseScale}
let moveMarkers = [];         // {mesh, delta}
let xray = false;
let won = false;
let moveCount = 0;
let selectedId = null;
let currentFile = null;       // file path of the loaded level
let currentSig = null;        // content signature of the loaded level
let anim = null;              // {mesh, from, to, t, dur, onDone}

function clearGroup() {
  for (const m of boardGroup.children.slice()) {
    boardGroup.remove(m);
    if (m.geometry) m.geometry.dispose();
    if (m.material) m.material.dispose();
  }
  carMeshes = new Map();
  glowLayers = [];
  selectionOutline = null;
  clearMarkers();
}

function buildScene() {
  clearGroup();
  size = board.size;
  half = (size - 1) / 2;

  // Wireframe cube outlining the play volume.
  const cubeGeo = new THREE.BoxGeometry(size, size, size);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(cubeGeo),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.32 })
  );
  boardGroup.add(edges);
  cubeGeo.dispose();

  // Cars.
  for (const car of board.cars) addCarMesh(car);

  // Exit glow + arrow on the +x face at the exit cell.
  buildExit();
}

function addCarMesh(car) {
  const sx = (car.axis === "x" ? car.length : 1) - GAP;
  const sy = (car.axis === "y" ? car.length : 1) - GAP;
  const sz = (car.axis === "z" ? car.length : 1) - GAP;
  const geo = new THREE.BoxGeometry(sx, sy, sz);
  const base = colorFor(car.color);
  // Emissive floor keeps colors bright even on faces away from the lights.
  const mat = new THREE.MeshLambertMaterial({
    color: base, emissive: base, emissiveIntensity: 0.28,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(carCenterWorld(car));
  mesh.userData.carId = car.id;
  mesh.userData.baseColor = base;
  boardGroup.add(mesh);
  carMeshes.set(car.id, mesh);
}

function buildExit() {
  const [ey, ez] = board.exitCell;
  const exitX = size / 2;
  const y0 = ey - half, z0 = ez - half;
  const glowMat = (op) => new THREE.MeshBasicMaterial({
    color: 0x5ae692, transparent: true, opacity: op, side: THREE.DoubleSide,
    depthWrite: false,
  });
  // Concentric halo on both faces (DoubleSide => visible inside and outside).
  for (const [sc, op] of [[1.7, 0.09], [1.35, 0.16], [1.05, 0.28]]) {
    const g = new THREE.PlaneGeometry(sc, sc);
    const m = new THREE.Mesh(g, glowMat(op));
    m.position.set(exitX + 0.01, y0, z0);
    m.rotation.y = Math.PI / 2;
    boardGroup.add(m);
    glowLayers.push({ mesh: m, baseOpacity: op, baseScale: 1 });
  }
  // Bright frame.
  const frame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(0.98, 0.98)),
    new THREE.LineBasicMaterial({ color: 0x96ffbe })
  );
  frame.position.set(exitX + 0.02, y0, z0);
  frame.rotation.y = Math.PI / 2;
  boardGroup.add(frame);
  // Arrow: shaft + cone pointing +x, base at the face.
  const aCol = 0x96ffbe;
  const shaft = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.1, 0.1),
    new THREE.MeshBasicMaterial({ color: aCol })
  );
  shaft.position.set(exitX + 0.2, y0, z0);
  boardGroup.add(shaft);
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.17, 0.34, 20),
    new THREE.MeshBasicMaterial({ color: aCol })
  );
  cone.position.set(exitX + 0.57, y0, z0);
  cone.rotation.z = -Math.PI / 2;   // point +x
  boardGroup.add(cone);
}

// ---- selection + move markers ---------------------------------------------
function clearMarkers() {
  for (const mk of moveMarkers) {
    boardGroup.remove(mk.mesh);
    mk.mesh.geometry.dispose();
    mk.mesh.material.dispose();
  }
  moveMarkers = [];
}

let selectionOutline = null;

function removeOutline() {
  if (selectionOutline) {
    selectionOutline.parent && selectionOutline.parent.remove(selectionOutline);
    selectionOutline.geometry.dispose();
    selectionOutline.material.dispose();
    selectionOutline = null;
  }
}

function setSelected(id) {
  // Deselect previous: restore its color and drop the outline.
  if (selectedId != null && carMeshes.has(selectedId)) {
    const m = carMeshes.get(selectedId);
    m.material.color.setHex(m.userData.baseColor);
  }
  removeOutline();
  const isNew = id != null && id !== selectedId;
  selectedId = id;
  clearMarkers();
  if (id != null && carMeshes.has(id)) {
    if (isNew) sndSelect();
    const m = carMeshes.get(id);
    m.material.color.setHex(lighten(m.userData.baseColor, 0.3));
    // Bright wireframe outline around the selected car (child => follows it).
    const car = board.car(id);
    const sx = (car.axis === "x" ? car.length : 1) - GAP + 0.14;
    const sy = (car.axis === "y" ? car.length : 1) - GAP + 0.14;
    const sz = (car.axis === "z" ? car.length : 1) - GAP + 0.14;
    selectionOutline = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(sx, sy, sz)),
      new THREE.LineBasicMaterial({ color: 0xffffff })
    );
    m.add(selectionOutline);
    buildMarkers(id);
  }
  refreshHud();
}

function buildMarkers(id) {
  // A dot at each cell the car can slide to, snapped to the grid (cell centers
  // along the car's own axis). Clicking one slides the car there.
  const car = board.car(id);
  const ai = AXIS_INDEX[car.axis];
  const addAt = (axisCoord, delta, isExit) => {
    const cell = car.anchor.slice();
    cell[ai] = axisCoord;
    const geo = new THREE.SphereGeometry(isExit ? 0.23 : 0.15, 18, 14);
    const mat = new THREE.MeshBasicMaterial({
      color: isExit ? 0x8dffb4 : 0xbfe9ff, transparent: true, opacity: 0.95,
    });
    const mk = new THREE.Mesh(geo, mat);
    mk.position.set(cell[0] - half, cell[1] - half, cell[2] - half);
    mk.userData.markerDelta = delta;
    boardGroup.add(mk);
    moveMarkers.push({ mesh: mk, delta });
  };
  // Forward: a dot at the new leading cell for each reachable stop. For the
  // player sliding out the exit, collapse the half-out stops into one big
  // "exit" node placed clearly OUTSIDE the cube.
  let cur = board, steps = 0;
  while (cur.canMove(id, +1)) {
    cur = cur.apply(id, +1); steps++;
    const moved = cur.car(id);
    const lead = moved.anchor[ai] + moved.length - 1;
    if (car.isPlayer && lead >= size) {
      if (cur.isWon()) { addAt(size + 1, steps, true); break; }
      if (steps > 14) break;
      continue;   // skip the half-exited intermediate positions
    }
    addAt(lead, steps, false);
    if (steps > 12) break;
  }
  // Backward: dot at the new trailing cell.
  cur = board; steps = 0;
  while (cur.canMove(id, -1)) {
    cur = cur.apply(id, -1); steps--;
    addAt(cur.car(id).anchor[ai], steps, false);
    if (steps < -12) break;
  }
}

// ---- moving ----------------------------------------------------------------
function slideSelected(totalDelta) {
  if (won || selectedId == null || totalDelta === 0 || anim) return;
  const id = selectedId;
  const sign = Math.sign(totalDelta);
  let applied = 0;
  let b = board;
  for (let i = 0; i < Math.abs(totalDelta); i++) {
    if (!b.canMove(id, sign)) break;
    b = b.apply(id, sign);
    applied++;
    if (b.isWon()) break;
  }
  if (applied === 0) return;
  board = b;
  moveCount += applied;
  sndMove();
  clearMarkers();
  // Animate to the new position.
  const mesh = carMeshes.get(id);
  const target = carCenterWorld(board.car(id));
  anim = {
    mesh, from: mesh.position.clone(), to: target,
    t: 0, dur: Math.min(0.45, MOVE_TIME * applied),
    onDone: () => {
      anim = null;
      if (board.isWon()) doWin();
      else if (selectedId === id) buildMarkers(id);  // refresh markers
      refreshHud();
    },
  };
  refreshHud();
}

// Camera-relative movement (WASDQE), orientation-aware like the desktop game.
// Each key maps to a screen direction -> the nearest world axis. The selected
// car only moves if that world axis is its own axis.
function gridStep(v) {
  const a = [Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)];
  const i = a[0] >= a[1] && a[0] >= a[2] ? 0 : a[1] >= a[2] ? 1 : 2;
  const s = [0, 0, 0];
  s[i] = v.getComponent(i) >= 0 ? 1 : -1;
  return s;
}
function camScreenSteps() {
  camera.updateMatrixWorld();
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
  const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
  const fwd = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2).multiplyScalar(-1);
  const r = gridStep(right), u = gridStep(up), f = gridStep(fwd);
  const neg = (s) => [-s[0], -s[1], -s[2]];
  return { up: u, down: neg(u), left: neg(r), right: r, forward: f, back: neg(f) };
}
function moveInScreenDir(dirName) {
  if (won || selectedId == null || anim) return;
  const car = board.car(selectedId);
  const step = camScreenSteps()[dirName];
  const delta = step[AXIS_INDEX[car.axis]];   // -1, 0, or +1
  if (delta !== 0) slideSelected(delta);
}

// ---- win -------------------------------------------------------------------
function doWin() {
  won = true;
  setSelected(null);
  const optimal = meta.min_moves;
  const isOpt = optimal != null && moveCount === optimal;
  elWin.textContent = isOpt ? "SOLVED" : "SOLVED";
  elWin.style.color = isOpt ? "#ffd75a" : "#86f0aa";
  elWinSub.textContent =
    optimal != null ? `${moveCount} moves  /  optimal ${optimal}` : `${moveCount} moves`;
  elWin.parentElement.style.display = "flex";   // centered overlay, not top-left
  sndWin();
  // Save best, keyed to the level's content signature (auto-resets on edit).
  if (currentFile) recordBest(currentFile, currentSig, moveCount);
}

// ---- best scores -----------------------------------------------------------
// Structural signature of a level (ignores color, so recolor.py doesn't reset
// scores). A best is keyed to this signature; if the level's layout is edited
// the signature changes and the old best is treated as stale (erased).
function levelSig(d) {
  const cars = (d.cars || [])
    .map((c) => `${c.is_player ? "P" : "-"}|${c.length}|${c.axis}|${(c.anchor || []).join(",")}`)
    .sort()
    .join(";");
  const basis = `${d.size}|${d.exit_face}|${(d.exit_cell || []).join(",")}|${cars}`;
  let h = 5381;
  for (let i = 0; i < basis.length; i++) h = ((h * 33) ^ basis.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

// Best is stored as JSON {m: moves, s: sig}. Anything else (old plain numbers,
// or a signature that no longer matches the current level) is stale: erase it
// and report no best. This is what resets the best when a level is updated.
function validatedBest(file, sig) {
  const key = `rh_best:${file}`;
  const raw = localStorage.getItem(key);
  if (raw == null) return null;
  let v = null;
  try { v = JSON.parse(raw); } catch (e) { /* legacy plain-number format */ }
  if (v && typeof v === "object" && typeof v.m === "number" && v.s === sig) return v.m;
  localStorage.removeItem(key);   // stale -> erase
  return null;
}

function recordBest(file, sig, moves) {
  const prev = validatedBest(file, sig);
  if (prev == null || moves < prev) {
    localStorage.setItem(`rh_best:${file}`, JSON.stringify({ m: moves, s: sig }));
    return moves;
  }
  return prev;
}

// ---- HUD -------------------------------------------------------------------
function bestFor() {
  return currentFile ? validatedBest(currentFile, currentSig) : null;
}
function refreshHud() {
  elMoves.textContent = String(moveCount);
  const best = bestFor();
  elBest.textContent = best != null ? `your best: ${best}` : "";
}

// ---- level loading ---------------------------------------------------------
const LEVELS_BASE = new URL("./levels/", import.meta.url);

const levelCache = new Map();
async function levelData(file) {
  if (!levelCache.has(file)) {
    // no-cache: puzzle files get edited in place, so the default cache would
    // serve an old layout under the same name.  Revalidates against the ETag.
    levelCache.set(file, await (await fetch(new URL(file, LEVELS_BASE),
                                            { cache: "no-cache" })).json());
  }
  return levelCache.get(file);
}

// Put a puzzle on screen without entering play, so the menu can show one behind
// itself and swap it on hover.  loadLevel is this plus the playing state.
async function mountBoard(file) {
  const d = await levelData(file);
  meta = d;
  board = boardFromJSON(d);
  startBoard = boardFromJSON(d);
  currentFile = file;
  currentSig = levelSig(d);
  moveCount = 0;
  won = false;
  selectedId = null;
  anim = null;
  buildScene();
  frameCamera();
  return d;
}

async function loadLevel(file, displayName) {
  resumeAudio();   // the menu click is a user gesture - unlock audio now
  const d = await mountBoard(file);
  elTitle.textContent = displayName;
  elDiff.textContent = (d.difficulty || "").toUpperCase();
  elWin.parentElement.style.display = "none";
  resetCamera();          // open every puzzle from the same logical angle
  showGame();
  frameCamera();          // play framing differs from the menu's
  refreshHud();
  resize();
}

function resetLevel() {
  if (!startBoard) return;
  board = cloneBoard(startBoard);
  moveCount = 0;
  won = false;
  selectedId = null;
  anim = null;
  elWin.parentElement.style.display = "none";
  buildScene();
  refreshHud();
}
function cloneBoard(b) {
  return new Board(b.size, b.exitFace, b.exitCell.slice(),
    b.cars.map((c) => c.clone()));
}

// ---- menu ------------------------------------------------------------------
// "" rather than a value: the menu's display mode is a layout decision and
// belongs to the stylesheet, which lays it out as a grid.
async function showMenu() {
  menu.style.display = "";
  hideGameUI();
  await ensureMenu();
  const at = currentFile ? catalogue.findIndex((e) => e.file === currentFile) : -1;
  if (at >= 0) {
    baseMenuAt = menuAt = at;      // keep showing whatever was just played
  } else {
    baseMenuAt = firstUnsolved();
    menuAt = -1;
    await previewLevel(baseMenuAt);
  }
  frameCamera();
}
function showGame() { menu.style.display = "none"; showGameUI(); }
function hideGameUI() {
  for (const el of [hud, goal, help, buttons]) el.style.display = "none";
  elWin.parentElement.style.display = "none";
}
function showGameUI() {
  hud.style.display = "block";
  goal.style.display = "block";
  help.style.display = "block";
  buttons.style.display = "flex";
}

let manifestData = null;

async function ensureMenu() {
  if (!manifestData) {
    // no-store so reordering/renaming puzzles is reflected without a hard refresh
    manifestData = await (await fetch(new URL("manifest.json", LEVELS_BASE),
      { cache: "no-store" })).json();
  }
  await renderMenu();
}

// Level content signatures, fetched lazily and cached for the session so the
// menu can tell whether each stored best still matches the level's layout.
const sigCache = new Map();
async function getSig(file) {
  if (sigCache.has(file)) return sigCache.get(file);
  let sig = null;
  try {
    sig = levelSig(await levelData(file));   // cached, so the menu readout can
  } catch (e) { /* missing / unreadable -> no signature */ }
  sigCache.set(file, sig);                   // quote min_moves without refetching
  return sig;
}

// Every level in menu order, so a hovered tile can be looked up by index.
const catalogue = [];
const tiles = [];
let baseMenuAt = 0;    // shown when nothing is hovered
let menuAt = -1;       // shown right now

function firstUnsolved() {
  const i = catalogue.findIndex((e) => validatedBest(e.file, sigCache.get(e.file)) == null);
  return i === -1 ? 0 : i;
}

// How many tiles go on a row, per block.  Filling every row to the brim is the
// obvious rule and the wrong one: a phone fits seven 42px tiles, so ten puzzles
// come out as 7 + 3.  Same row count, spread evenly, reads far better -- 5 + 5.
// Recomputed on resize, so it holds at any width and any puzzle count.
function layoutGrids() {
  const root = getComputedStyle(document.documentElement);
  const tile = parseFloat(root.getPropertyValue("--rh-tile")) || 56;
  const gap = parseFloat(root.getPropertyValue("--rh-gap")) || 8;
  const avail = menuBlocks.clientWidth || window.innerWidth;
  const maxCols = Math.max(1, Math.floor((avail + gap) / (tile + gap)));
  for (const grid of document.querySelectorAll(".rh-grid")) {
    const n = grid.children.length;
    if (!n) continue;
    const rows = Math.ceil(n / maxCols);
    grid.style.setProperty("--cols", Math.ceil(n / rows));
  }
}

// What the line under the grid says.  With no tile hovered it is the overall
// progress; hovering one names it and quotes your best, which is the thing a
// grid of numbered tiles would otherwise lose.
function menuLine(at) {
  if (at == null || !catalogue[at]) {
    const perBlock = new Map();
    for (const e of catalogue) {
      const row = perBlock.get(e.key) || { title: e.title, n: 0, done: 0 };
      row.n += 1;
      if (validatedBest(e.file, sigCache.get(e.file)) != null) row.done += 1;
      perBlock.set(e.key, row);
    }
    return [...perBlock.values()]
      .map((r) => `${r.title.toLowerCase()}: ${r.done} of ${r.n} solved`)
      .join(", ");
  }
  const entry = catalogue[at];
  const best = validatedBest(entry.file, sigCache.get(entry.file));
  const optimal = (levelCache.get(entry.file) || {}).min_moves;
  const facts = [];
  if (best != null) facts.push(`your best: ${best}`);
  if (optimal != null) facts.push(`optimal: ${optimal}`);
  if (best == null) facts.push("not solved yet");
  // Comma-separated rather than wide gaps: "optimal: 16     not solved yet"
  // read as though the 16 belonged to the phrase after it.
  return facts.length ? `${entry.label} — ${facts.join(", ")}` : entry.label;
}

// Hovering a tile puts that puzzle behind the menu.  A line of text could only
// list a size and a difficulty; showing the actual board says far more.
async function previewLevel(at) {
  if (menu.style.display === "none" || at === menuAt || !catalogue[at]) return;
  menuAt = at;
  await mountBoard(catalogue[at].file);
}

function hoverOn(at) { menuStatus.textContent = menuLine(at); previewLevel(at); }
function hoverOff() { menuStatus.textContent = menuLine(null); previewLevel(baseMenuAt); }

async function renderMenu() {
  if (!manifestData) return;
  // Resolve every level's signature first so best/solved state is accurate.
  await Promise.all(manifestData.columns.flatMap((c) => c.files).map(getSig));

  const rebuild = catalogue.length === 0;
  if (rebuild) {
    for (const col of manifestData.columns) {
      col.files.forEach((file, i) => catalogue.push({
        file, key: col.key, title: col.title,
        label: `${col.label_prefix}-${String(i + 1).padStart(2, "0")}`,
        place: i + 1,
      }));
    }
  }

  if (rebuild) {
    menuBlocks.innerHTML = "";
    tiles.length = 0;
    for (const col of manifestData.columns) {
      const block = document.createElement("div");
      const h = document.createElement("div");
      h.className = "rh-block-title rh-col-" + col.key;
      h.textContent = col.title;
      block.appendChild(h);

      const grid = document.createElement("div");
      grid.className = "rh-grid";
      catalogue.forEach((entry, at) => {
        if (entry.key !== col.key) return;
        const tile = document.createElement("button");
        tile.type = "button";
        tile.className = "rh-tile";   // colour comes from state, not from block
        tile.title = entry.label;
        tile.addEventListener("click", () => loadLevel(entry.file, entry.label));
        tile.addEventListener("pointerenter", () => hoverOn(at));
        tile.addEventListener("pointerleave", hoverOff);
        tile.addEventListener("focus", () => hoverOn(at));
        tile.addEventListener("blur", hoverOff);
        grid.appendChild(tile);
        tiles[at] = tile;
      });
      if (col.files.length === 0) {
        const none = document.createElement("div");
        none.className = "rh-none";
        none.textContent = "(none yet)";
        block.appendChild(none);
      }
      block.appendChild(grid);
      menuBlocks.appendChild(block);
    }
    layoutGrids();
  }

  // Solved state changes as you play, so refresh it every time.  The move
  // counts themselves live in the line under the grid rather than on the tile,
  // which keeps the tiles readable at a glance.
  catalogue.forEach((entry, at) => {
    const tile = tiles[at];
    if (!tile) return;
    const best = validatedBest(entry.file, sigCache.get(entry.file));
    tile.classList.toggle("rh-solved", best != null);
    tile.textContent = String(entry.place);
    tile.title = best != null ? `${entry.label} - best ${best}` : entry.label;
  });
  menuStatus.textContent = menuLine(null);
}

// ---- input -----------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const pointers = new Map();   // active pointers: id -> {x, y}
let dragging = false;
let downPos = null;
let movedDuringDrag = false;
let pinching = false;
let pinchDist = 0;

function pointerNDC(x, y, rect) {
  ndc.x = ((x - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((y - rect.top) / rect.height) * 2 + 1;
}
function twoFingerDist() {
  const pts = [...pointers.values()];
  return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
}

renderer.domElement.addEventListener("pointerdown", (e) => {
  resumeAudio();
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  renderer.domElement.setPointerCapture(e.pointerId);
  if (pointers.size === 2) {           // start pinch-zoom (mobile)
    pinching = true;
    pinchDist = twoFingerDist();
    dragging = false;
  } else if (pointers.size === 1) {
    dragging = true;
    movedDuringDrag = false;
    downPos = { x: e.clientX, y: e.clientY };
  }
});

renderer.domElement.addEventListener("pointermove", (e) => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinching && pointers.size >= 2) {
    const d = twoFingerDist();
    camRadius = Math.min(30, Math.max(5, camRadius + (pinchDist - d) * 0.03));
    pinchDist = d;
    return;
  }
  if (!dragging) return;
  const dx = e.movementX || 0, dy = e.movementY || 0;
  if (Math.abs(e.clientX - downPos.x) + Math.abs(e.clientY - downPos.y) > 4)
    movedDuringDrag = true;
  if (movedDuringDrag) {
    camTheta -= dx * 0.008;
    camPhi = Math.min(Math.PI - 0.05, Math.max(0.05, camPhi - dy * 0.008));
  }
});

function endPointer(e) {
  pointers.delete(e.pointerId);
  if (pinching) {                      // finishing a pinch, not a click
    if (pointers.size < 2) { pinching = false; dragging = false; }
    return false;
  }
  dragging = false;
  return true;                         // eligible to be treated as a click
}

renderer.domElement.addEventListener("pointercancel", endPointer);
renderer.domElement.addEventListener("pointerup", (e) => {
  const wasClick = endPointer(e);
  if (!wasClick || movedDuringDrag || won || anim) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC(e.clientX, e.clientY, rect);
  raycaster.setFromCamera(ndc, camera);
  // Move markers first (so clicking a target moves).
  if (moveMarkers.length) {
    const hits = raycaster.intersectObjects(moveMarkers.map((m) => m.mesh));
    if (hits.length) { slideSelected(hits[0].object.userData.markerDelta); return; }
  }
  // Otherwise, select a car.
  const carHits = raycaster.intersectObjects([...carMeshes.values()]);
  if (carHits.length) setSelected(carHits[0].object.userData.carId);
  else setSelected(null);
});

renderer.domElement.addEventListener("wheel", (e) => {
  e.preventDefault();
  camRadius = Math.min(30, Math.max(5, camRadius + Math.sign(e.deltaY) * 1.0));
}, { passive: false });

window.addEventListener("keydown", (e) => {
  if (menu.style.display !== "none") return;
  const k = e.key;
  const lk = k.toLowerCase();
  if (k === "Escape") { setSelected(null); }
  else if (lk === "t") { toggleXray(); }
  else if (lk === "r") { resetLevel(); }
  else if (lk === "m") { showMenu(); }
  else if (lk === "w") { moveInScreenDir("up"); }
  else if (lk === "s") { moveInScreenDir("down"); }
  else if (lk === "a") { moveInScreenDir("left"); }
  else if (lk === "d") { moveInScreenDir("right"); }
  else if (lk === "e") { moveInScreenDir("forward"); }
  else if (lk === "q") { moveInScreenDir("back"); }
});

function toggleXray() {
  xray = !xray;
  for (const m of carMeshes.values()) {
    m.material.transparent = xray;
    m.material.opacity = xray ? 0.4 : 1.0;
    m.material.needsUpdate = true;
  }
}

// Buttons
$("rh-btn-xray").addEventListener("click", () => { sndClick(); toggleXray(); });
$("rh-btn-reset").addEventListener("click", () => { sndClick(); resetLevel(); });
$("rh-btn-menu").addEventListener("click", () => { sndClick(); showMenu(); });
const soundBtn = $("rh-btn-sound");
if (soundBtn) {
  soundBtn.textContent = muted ? "Sound: off" : "Sound: on";
  soundBtn.addEventListener("click", toggleMute);
}

// ---- animation loop --------------------------------------------------------
let lastT = performance.now();
function tick(now) {
  const dt = (now - lastT) / 1000;
  lastT = now;

  // Pulse the exit glow.
  const p = (Math.sin(now * 0.0045) + 1) * 0.5;
  for (const g of glowLayers) {
    g.mesh.material.opacity = g.baseOpacity * (0.55 + 0.45 * p);
    const s = 1 + 0.06 * p;
    g.mesh.scale.set(s, s, s);
  }
  // Pulse the move markers slightly so they read as interactive.
  for (const mk of moveMarkers) {
    const s = 1 + 0.18 * p;
    mk.mesh.scale.set(s, s, s);
  }

  // Slide animation.
  if (anim) {
    anim.t += dt;
    const a = Math.min(1, anim.t / anim.dur);
    const e = a < 0.5 ? 2 * a * a : 1 - Math.pow(-2 * a + 2, 2) / 2; // easeInOut
    anim.mesh.position.lerpVectors(anim.from, anim.to, e);
    if (a >= 1) { anim.mesh.position.copy(anim.to); const d = anim.onDone; anim = null; d(); }
  }

  // Idle spin behind the menu, but yield the moment the board is grabbed.
  if (menu.style.display !== "none" && pointers.size === 0) {
    camTheta += (MENU_SPIN * Math.PI) / 180 * dt;
  }

  updateCamera();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

// ---- helpers ---------------------------------------------------------------
function lighten(hex, amt) {
  const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
  const lr = Math.round(r + (255 - r) * amt);
  const lg = Math.round(g + (255 - g) * amt);
  const lb = Math.round(b + (255 - b) * amt);
  return (lr << 16) | (lg << 8) | lb;
}

// ---- boot ------------------------------------------------------------------
resize();
updateCamera();
showMenu();          // builds the menu, then mounts a board to spin behind it
requestAnimationFrame(tick);
