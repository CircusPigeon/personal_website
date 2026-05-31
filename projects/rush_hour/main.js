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
let levelKey = null;          // localStorage key for best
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
  selectedId = id;
  clearMarkers();
  if (id != null && carMeshes.has(id)) {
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
    const geo = new THREE.SphereGeometry(0.15, 16, 12);
    const mat = new THREE.MeshBasicMaterial({
      color: isExit ? 0x9affc0 : 0xbfe9ff, transparent: true, opacity: 0.92,
    });
    const mk = new THREE.Mesh(geo, mat);
    mk.position.set(cell[0] - half, cell[1] - half, cell[2] - half);
    mk.userData.markerDelta = delta;
    boardGroup.add(mk);
    moveMarkers.push({ mesh: mk, delta });
  };
  // Forward: dot at the new leading cell for each reachable stop.
  let cur = board, steps = 0;
  while (cur.canMove(id, +1)) {
    cur = cur.apply(id, +1); steps++;
    const moved = cur.car(id);
    const exited = cur.isWon();
    const lead = exited ? size : moved.anchor[ai] + moved.length - 1;
    addAt(lead, steps, exited && car.isPlayer);
    if (exited) break;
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
  // Save best (per puzzle, reset if the layout changed).
  if (levelKey) {
    const prev = parseInt(localStorage.getItem(levelKey) || "0", 10);
    if (!prev || moveCount < prev) localStorage.setItem(levelKey, String(moveCount));
  }
}

// ---- HUD -------------------------------------------------------------------
function bestFor() {
  if (!levelKey) return null;
  const v = parseInt(localStorage.getItem(levelKey) || "", 10);
  return Number.isFinite(v) ? v : null;
}
function refreshHud() {
  elMoves.textContent = String(moveCount);
  const best = bestFor();
  elBest.textContent = best != null ? `your best: ${best}` : "";
}

// ---- level loading ---------------------------------------------------------
const LEVELS_BASE = new URL("./levels/", import.meta.url);

async function loadLevel(file, displayName) {
  const resp = await fetch(new URL(file, LEVELS_BASE));
  const d = await resp.json();
  meta = d;
  board = boardFromJSON(d);
  startBoard = boardFromJSON(d);
  moveCount = 0;
  won = false;
  selectedId = null;
  levelKey = `rh_best:${file}`;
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
    manifestData = await (await fetch(new URL("manifest.json", LEVELS_BASE))).json();
  }
  renderMenu();
}

function renderMenu() {
  if (!manifestData) return;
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
      const best = parseInt(localStorage.getItem(`rh_best:${file}`) || "", 10);
      const solved = Number.isFinite(best);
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
let dragging = false;
let downPos = null;
let movedDuringDrag = false;

function pointerNDC(e, rect) {
  ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

renderer.domElement.addEventListener("pointerdown", (e) => {
  dragging = true;
  movedDuringDrag = false;
  downPos = { x: e.clientX, y: e.clientY };
  renderer.domElement.setPointerCapture(e.pointerId);
});

renderer.domElement.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const dx = e.movementX || 0, dy = e.movementY || 0;
  if (Math.abs(e.clientX - downPos.x) + Math.abs(e.clientY - downPos.y) > 4)
    movedDuringDrag = true;
  if (movedDuringDrag) {
    camTheta -= dx * 0.008;
    camPhi = Math.min(Math.PI - 0.05, Math.max(0.05, camPhi - dy * 0.008));
  }
});

renderer.domElement.addEventListener("pointerup", (e) => {
  dragging = false;
  if (movedDuringDrag || won || anim) return;  // it was an orbit drag
  // Treat as a click: raycast.
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC(e, rect);
  raycaster.setFromCamera(ndc, camera);
  // Move markers first (so clicking a target moves).
  if (moveMarkers.length) {
    const hits = raycaster.intersectObjects(moveMarkers.map((m) => m.mesh));
    if (hits.length) {
      slideSelected(hits[0].object.userData.markerDelta);
      return;
    }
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
$("rh-btn-xray").addEventListener("click", toggleXray);
$("rh-btn-reset").addEventListener("click", resetLevel);
$("rh-btn-menu").addEventListener("click", showMenu);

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
