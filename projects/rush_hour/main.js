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
const menuCols = $("rh-menu-cols");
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

function resize() {
  const w = wrap.clientWidth, h = wrap.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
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

async function loadLevel(file, displayName) {
  resumeAudio();   // the menu click is a user gesture - unlock audio now
  const resp = await fetch(new URL(file, LEVELS_BASE));
  const d = await resp.json();
  meta = d;
  board = boardFromJSON(d);
  startBoard = boardFromJSON(d);
  moveCount = 0;
  won = false;
  selectedId = null;
  currentFile = file;
  currentSig = levelSig(d);
  elTitle.textContent = displayName;
  elDiff.textContent = (d.difficulty || "").toUpperCase();
  elWin.parentElement.style.display = "none";
  resetCamera();          // open every puzzle from the same logical angle
  buildScene();
  refreshHud();
  showGame();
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
function showMenu() { menu.style.display = "flex"; hideGameUI(); ensureMenu(); }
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
    const d = await (await fetch(new URL(file, LEVELS_BASE))).json();
    sig = levelSig(d);
  } catch (e) { /* missing / unreadable -> no signature */ }
  sigCache.set(file, sig);
  return sig;
}

// One-time migration to the signature format. Each legacy best (a bare number)
// is "grandfathered" by stamping it with its level's current signature, so old
// scores are preserved -- EXCEPT files listed here, which were edited and start
// fresh. After this runs once, edits auto-reset via the signature check, so the
// list below only matters for this single migration.
const RESET_ON_UPDATE = new Set(["custom/07.json"]);
const BEST_MIGRATION_FLAG = "rh_best_migrated";

function migrateBestsOnce() {
  if (!manifestData || localStorage.getItem(BEST_MIGRATION_FLAG)) return;
  for (const file of manifestData.columns.flatMap((c) => c.files)) {
    const key = `rh_best:${file}`;
    const raw = localStorage.getItem(key);
    if (raw == null) continue;
    let v = null;
    try { v = JSON.parse(raw); } catch (e) { /* legacy bare number */ }
    if (v && typeof v === "object" && typeof v.s === "string") continue; // already migrated
    if (RESET_ON_UPDATE.has(file)) {
      localStorage.removeItem(key);                 // edited level -> clear
      continue;
    }
    const m = parseInt(raw, 10);
    const sig = sigCache.get(file);
    if (Number.isFinite(m) && sig != null) {
      localStorage.setItem(key, JSON.stringify({ m, s: sig }));   // grandfather
    } else {
      localStorage.removeItem(key);
    }
  }
  localStorage.setItem(BEST_MIGRATION_FLAG, "1");
}

async function renderMenu() {
  if (!manifestData) return;
  // Resolve every level's signature first so best/solved state is accurate.
  await Promise.all(manifestData.columns.flatMap((c) => c.files).map(getSig));
  migrateBestsOnce();   // one-time: grandfather legacy bests, clear edited ones

  menuCols.innerHTML = "";
  for (const col of manifestData.columns) {
    const colDiv = document.createElement("div");
    colDiv.className = "rh-col";
    const h = document.createElement("div");
    h.className = "rh-col-title rh-col-" + col.key;
    h.textContent = col.title;
    colDiv.appendChild(h);
    let i = 0;
    for (const file of col.files) {
      i++;
      const label = `${col.label_prefix}-${String(i).padStart(2, "0")}`;
      const sig = sigCache.get(file);
      const best = sig != null ? validatedBest(file, sig) : null;
      const solved = best != null;
      const btn = document.createElement("button");
      btn.className = "rh-level rh-col-" + col.key + (solved ? " rh-solved" : "");
      btn.innerHTML = solved
        ? `<span>${label}</span><span class="rh-best-tag">best: ${best}</span>`
        : `<span>${label}</span>`;
      btn.addEventListener("click", () => loadLevel(file, label));
      colDiv.appendChild(btn);
    }
    if (col.files.length === 0) {
      const none = document.createElement("div");
      none.className = "rh-none";
      none.textContent = "(none yet)";
      colDiv.appendChild(none);
    }
    menuCols.appendChild(colDiv);
  }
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
ensureMenu();
showMenu();
requestAnimationFrame(tick);
