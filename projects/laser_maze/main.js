// Laser Maze 3D -- web renderer (Three.js).  A port of the desktop game's
// game3d.py, keeping its layout, palette, controls and beam timing.
//
// Angle each mirror, then fire.  The beam travels in real time and only reacts
// when it actually reaches something.  Drag to turn the cube, scroll to zoom,
// click a mirror to select it and again to cycle its angle.
//
// The puzzle itself lives in engine.js, which imports no renderer.  There is no
// solver here: levels ship pre-verified, so the browser only ever traces beams.

import * as THREE from "three";
import * as E from "./engine.js";
import * as S from "./scene.js";
import { SoundBank } from "./sound.js";

const TITLE = "title", PLAY = "play";
const EDIT = "edit", FIRING = "firing", DONE = "done";

const BEAM_SPEED = 4.2;          // cells per second
const CORE = 0.075, GLOW = 0.20;
const SPIN_SPEED = 6.0;          // degrees per second, title screen idle spin

// The title screen gives the cube its own box -- the left column on a wide
// window, a band above the grid on a narrow one.  The desktop can hard-code a
// lift and a zoom because its window is one shape; a web page cannot, so the
// cube is fitted to whatever rectangle #lm-stage-slot ends up being and CSS
// stays in charge of the layout.
// How much of its slot the cube is allowed to fill.  Deliberately over 1: the
// fit below is worst-case over a whole turn, so at 1.0 the cube only just
// touches the slot at its widest azimuth and looks undersized at every other
// one.  Letting it overrun means it reads at the right size most of the time
// and grazes the title or the grid at the extremes, which is the better trade.
const TITLE_FILL = 1.32;

// Playing, the box is allowed to pass behind the HUD and the control bar (both
// sit on translucent panels), but never off the edge of the screen.
const PLAY_FILL = 0.94;

const LAYER_KEYS = { q: -1, e: 1, "[": -1, "]": 1 };

// --- DOM ---------------------------------------------------------------------

const $ = (id) => document.getElementById(id);
const wrap = $("lm-canvas-wrap");
const titleUI = $("lm-title-screen");
const playUI = $("lm-play-ui");
const elBlocks = $("lm-blocks");
const elTitleStatus = $("lm-title-status");
const elLevel = $("lm-level");
const elStatus = $("lm-status");
const elRight = $("lm-right");
const elMirror = $("lm-mirror");
const btnFire = $("lm-fire");
const btnSound = $("lm-btn-sound");
const btnHint = $("lm-btn-hint");

// --- sound -------------------------------------------------------------------

const sfx = new SoundBank();
sfx.muted = localStorage.getItem("lm_muted") === "1";

function unlockAudio() { sfx.unlock(); }

function toggleMute() {
  sfx.muted = !sfx.muted;
  localStorage.setItem("lm_muted", sfx.muted ? "1" : "0");
  btnSound.textContent = sfx.muted ? "Sound: off" : "Sound: on";
  if (!sfx.muted) { unlockAudio(); sfx.play("ui"); }
}

// --- progress ----------------------------------------------------------------

// Keyed by level file rather than by the name inside it, so renaming a level in
// the editor does not silently inherit another one's tick.
const PROGRESS_KEY = "lm_solved_v2";

// v1 keyed progress against the old 25-level main set.  Cutting that to 10
// renumbered the files, so a stored main/NN.json now names a different puzzle
// and its tick is meaningless -- those are dropped once, on first load.  The
// custom files never moved, so their progress carries over untouched.
function loadProgress() {
  try {
    const current = localStorage.getItem(PROGRESS_KEY);
    if (current !== null) return new Set(JSON.parse(current));

    const stale = localStorage.getItem("lm_solved");
    if (stale === null) return new Set();
    const kept = new Set(JSON.parse(stale).filter((f) => !f.startsWith("main/")));
    localStorage.removeItem("lm_solved");
    localStorage.setItem(PROGRESS_KEY, JSON.stringify([...kept]));
    return kept;
  } catch (e) { return new Set(); }
}
function saveProgress() {
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify([...completed])); }
  catch (e) { /* private mode: progress just does not persist */ }
}
const completed = loadProgress();

// --- Three.js setup ----------------------------------------------------------

const scene = new THREE.Scene();
scene.background = new THREE.Color(S.C.bg);

// fov 40 matches Ursina's default, so the framing distances carry over unchanged.
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
wrap.appendChild(renderer.domElement);

const boardGroup = new THREE.Group();
scene.add(boardGroup);

// Orbit state (spherical around the origin).  The starting angles match the
// desktop's rotation_x=24 / rotation_y=-34 opening view.
const DEF_THETA = -0.593, DEF_PHI = 1.152;
let camTheta = DEF_THETA, camPhi = DEF_PHI, camRadius = 20;

function updateCamera() {
  camera.position.set(
    camRadius * Math.sin(camPhi) * Math.sin(camTheta),
    camRadius * Math.cos(camPhi),
    camRadius * Math.sin(camPhi) * Math.cos(camTheta)
  );
  camera.lookAt(0, 0, 0);
}

// Park the puzzle somewhere other than the middle of the canvas by shifting the
// frustum rather than the board.  Moving the board instead would work at the
// pivot but shear the picture either side of it, because a world-space slide
// moves near geometry further across the screen than far geometry; an off-axis
// frustum is a constant translation at every depth.
function setViewCentre(px, py, W, H) {
  if (px === 0 && py === 0) camera.clearViewOffset();
  else camera.setViewOffset(W, H, -px, -py, W, H);
}

// The outermost points anything is drawn at: the wireframe's corners, and the
// entry and exit ports, which sit a cell *outside* the box and so decide the
// silhouette as often as the box does.
function contentPoints(lv) {
  const pts = [];
  for (const x of [-0.5, lv.size[0] - 0.5])
    for (const y of [-0.5, lv.size[1] - 0.5])
      for (const z of [-0.5, lv.size[2] - 0.5]) pts.push(S.toWorld([x, y, z], lv.size));
  const start = S.toWorld(lv.start[0], lv.size);
  const step = E.DIRS[lv.start[1]];
  pts.push(start);
  pts.push(new THREE.Vector3(start.x + step[0] * 0.75,
                             start.y + step[1] * 0.75,
                             start.z + step[2] * 0.75));
  pts.push(S.toWorld(lv.exit, lv.size));
  return pts;
}

// The closest the camera can sit and still keep every one of those points
// inside the slot, at every azimuth of the idle spin.
//
// Two earlier attempts at this were analytic and both came out wrong.  A cube
// is about 1.55 edges tall corner-on, but the ports push past that by a
// different amount on every level; and even with the ports measured, treating
// screen size as proportional to world size ignores perspective, which
// magnifies the near bottom corner by nearly half again at these distances.
// So this projects the points properly and bisects on the distance.
const FIT_STEPS = 36;

function fitRadius(lv, rect, W, H, fill) {
  const pts = contentPoints(lv);
  const tanHalf = Math.tan((camera.fov * Math.PI) / 360);
  const aspect = W / H;
  const wantX = (rect.width * fill) / W;    // allowed |ndc.x|
  const wantY = (rect.height * fill) / H;   // allowed |ndc.y|

  let reach = 0;
  for (const p of pts) reach = Math.max(reach, p.length());

  const u = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  // How far outside the slot the worst point lands, as a multiple of the slot.
  // Falls as the camera pulls back, so it bisects cleanly.
  const spill = (r) => {
    let worst = 0;
    for (let i = 0; i < FIT_STEPS; i++) {
      const th = (i / FIT_STEPS) * Math.PI * 2;
      u.set(Math.sin(camPhi) * Math.sin(th), Math.cos(camPhi),
            Math.sin(camPhi) * Math.cos(th)).normalize();
      x.crossVectors(up, u).normalize();
      y.crossVectors(u, x);
      for (const p of pts) {
        const depth = r - p.dot(u);      // camera looks down -z, so this is > 0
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

// Pull back far enough for this box to fit, whatever size it is.
function frameCamera() {
  if (!level) return;
  const W = wrap.clientWidth || 1, H = wrap.clientHeight || 1;

  if (screenMode !== TITLE) {
    // The desktop's fixed distance assumes a landscape window: it only ever
    // checks height, so in portrait the box runs off both sides of the screen.
    // Take whichever is further back -- on a wide window the original distance
    // already fits and nothing changes, on a phone the fit pulls back.
    const extent = Math.max(level.size[0], level.size[1], level.size[2]);
    const whole = { left: 0, top: 0, width: W, height: H };
    camRadius = Math.max(2.1 * extent + 5.0,
                         fitRadius(level, whole, W, H, PLAY_FILL));
    setViewCentre(0, 0, W, H);
    return;
  }

  const box = $("lm-stage-slot").getBoundingClientRect();
  const rect = box.width > 60 && box.height > 60
    ? box
    : { left: 0, top: H * 0.18, width: W, height: H * 0.5 };

  // TITLE_FILL is over 1 so the cube can spill past its slot, but on a narrow
  // portrait screen that spill would run off the edge -- so it is also fitted
  // to the whole viewport and the further of the two distances wins.
  camRadius = Math.max(fitRadius(level, rect, W, H, TITLE_FILL),
                       fitRadius(level, { width: W, height: H }, W, H, 0.98));
  setViewCentre(rect.left + rect.width / 2 - W / 2,
                rect.top + rect.height / 2 - H / 2, W, H);
}

function resize() {
  const w = wrap.clientWidth, h = wrap.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h || 1;
  camera.updateProjectionMatrix();
  layoutGrids();          // row split depends on how many tiles fit the width
  frameCamera();          // the title framing depends on the layout, so re-fit
}
window.addEventListener("resize", resize);

// --- state -------------------------------------------------------------------

const catalogue = [];        // { file, level, blockKey, blockLabel, place, total }
let level = null;
let levelEntry = null;
let orient = {};
let screenMode = TITLE;
let phase = EDIT;
// Which mirrors you have turned, not how many turns you made: cycling one
// mirror through its six angles to look at them is not six moves' worth of
// progress, and counting it that way punished exploring.
const turned = new Set();
let selected = null;         // cell key
let hovered = null;          // cell key
let sliceAxis = null;
let sliceIndex = 0;

const mirrorSlots = new Map();   // cell key -> { cell, group, frame, plate, hit }
const blockMeshes = new Map();   // cell key -> mesh
let hitboxes = [];
let goalMesh = null;
let staticGroup = null;

// beam
let beamParts = [];          // [core, glow, core, glow, ...]
let ghostParts = [];
let segments = [];           // [{ a, b, length }]
let cum = [0];
let vertexAt = [0];
let result = null;
let front = 0;
let nextVertex = 1;
let bounceStep = 0;
let solved = false;
let orbMeshes = new Map();
let missingOrbs = [];
// Orb hint labels, cell key -> sprite.  The toggle resets with every level:
// a hint is something you ask for about the puzzle in front of you, and having
// the answer already on screen when a new one opens takes the level away
// before you have looked at it.
let orbLabels = new Map();
let hintOn = false;

// --- board -------------------------------------------------------------------

function clearBoard() {
  for (const child of [...boardGroup.children]) {
    boardGroup.remove(child);
    S.disposeTree(child);
  }
  mirrorSlots.clear();
  blockMeshes.clear();
  orbLabels.clear();
  hitboxes = [];
  beamParts = [];
  ghostParts = [];
  goalMesh = null;
  staticGroup = null;
}

const HIT_MATERIAL = new THREE.MeshBasicMaterial({
  colorWrite: false, depthWrite: false,   // invisible, but still raycastable
});

function buildScene() {
  clearBoard();

  staticGroup = new THREE.Group();
  staticGroup.add(S.wireBox(level.size));
  const dots = S.cellDots(level);
  if (dots) staticGroup.add(dots);

  const ports = S.portMarkers(level);
  staticGroup.add(ports.entry, ports.stub, ports.goal);
  goalMesh = ports.goal;
  boardGroup.add(staticGroup);

  for (const cell of level.blocks) {
    const mesh = new THREE.Mesh(S.UNIT_BOX, S.basicMaterial(S.C.block));
    mesh.scale.setScalar(0.68);
    mesh.position.copy(S.toWorld(cell, level.size));
    boardGroup.add(mesh);
    blockMeshes.set(E.key(cell), mesh);
  }

  orbMeshes = new Map();
  for (const cell of level.orbs) {
    const mesh = new THREE.Mesh(S.UNIT_SPHERE, S.basicMaterial(S.C.orb_off));
    mesh.scale.setScalar(0.17);
    mesh.position.copy(S.toWorld(cell, level.size));
    boardGroup.add(mesh);
    orbMeshes.set(E.key(cell), mesh);
  }

  orbLabels = new Map();
  const labelGrow = S.labelScale(level.size);
  level.orbOrder.forEach((cell, at) => {
    const sprite = S.orbLabel(at + 1);
    sprite.scale.setScalar(S.LABEL_SIZE * labelGrow);
    sprite.position.copy(S.toWorld(cell, level.size));
    sprite.position.y += S.LABEL_LIFT * labelGrow;
    boardGroup.add(sprite);
    orbLabels.set(E.key(cell), sprite);
  });
  applyHint();

  for (const cell of level.mirrors) {
    const group = new THREE.Group();
    group.position.copy(S.toWorld(cell, level.size));

    // The click target is a fat box on the whole cell, not the thin pane: the
    // pane is easy to miss edge-on, which made mirrors feel unresponsive.
    const hit = new THREE.Mesh(S.UNIT_BOX, HIT_MATERIAL);
    hit.scale.setScalar(0.92);
    hit.userData.cellKey = E.key(cell);
    group.add(hit);

    const slot = { cell, group, frame: null, plate: null, hit };
    boardGroup.add(group);
    mirrorSlots.set(E.key(cell), slot);
    refreshMirror(E.key(cell));
  }
  applySlice();
}

// Redraw a mirror: an angle-coloured frame around a glass plate.  The frame
// carries one of six colours, one per angle, so a mirror's whole state is
// readable at a glance; the plate is translucent so a crowded box stays
// legible behind it.
function refreshMirror(cellKey) {
  const slot = mirrorSlots.get(cellKey);
  const orientation = orient[cellKey];
  for (const part of ["frame", "plate"]) {
    if (slot[part]) {
      slot.group.remove(slot[part]);
      slot[part].material.dispose();
      slot[part] = null;
    }
  }
  slot.frame = new THREE.Mesh(S.frameGeometry(orientation),
                              S.basicMaterial(S.orientationColour(orientation)));
  slot.frame.material.side = THREE.DoubleSide;
  slot.plate = new THREE.Mesh(S.plateGeometry(orientation),
                              S.basicMaterial(S.C.plate, S.PLATE_ALPHA));
  slot.plate.material.side = THREE.DoubleSide;
  slot.group.add(slot.frame, slot.plate);
}

function cycle(cellKey, step) {
  const current = E.ORIENTATIONS.indexOf(orient[cellKey]);
  const n = E.ORIENTATIONS.length;
  setOrientation(cellKey, E.ORIENTATIONS[((current + step) % n + n) % n]);
}

function setOrientation(cellKey, orientation) {
  if (phase === DONE) stashGhost();
  if (phase !== EDIT) clearBeam();
  orient[cellKey] = orientation;
  refreshMirror(cellKey);
  selected = cellKey;
  turned.add(cellKey);
  sfx.flip(E.ORIENTATIONS.indexOf(orientation));
  applySlice();
}

// Fade and un-click everything outside the active layer.
function applySlice() {
  const playing = screenMode === PLAY;
  hitboxes = [];
  const shownAt = (cell) => sliceAxis === null || cell[sliceAxis] === sliceIndex;

  // Blocks fade too: at 6^3 there can be a dozen of them, and leaving them
  // solid buries the layer you are trying to read.
  for (const [cellKey, mesh] of blockMeshes) {
    const shown = shownAt(E.unkey(cellKey));
    setOpacity(mesh, shown ? 1.0 : 0.12);
  }
  for (const [cellKey, slot] of mirrorSlots) {
    const shown = shownAt(slot.cell);
    setOpacity(slot.plate, shown ? S.PLATE_ALPHA : 0.10);
    setOpacity(slot.frame, shown ? 1.0 : 0.12);
    if (shown && playing) hitboxes.push(slot.hit);
  }
}

// The hint is an overlay rather than part of the box: the labels ignore the
// slice, exactly as the orbs they belong to already do, and they stay off on
// the title screen, where a hovered level is a preview and not yet a puzzle.
function applyHint() {
  const show = hintOn && screenMode === PLAY;
  for (const sprite of orbLabels.values()) sprite.visible = show;
  if (!btnHint) return;

  const usable = !!level && level.hasHint;
  btnHint.disabled = !usable;
  btnHint.classList.toggle("lm-on", usable && hintOn);
  btnHint.setAttribute("aria-pressed", usable && hintOn ? "true" : "false");
  btnHint.title = !usable
    ? (level && level.orbs.length ? "no hint recorded for this level"
                                 : "this level has no orbs")
    : (hintOn ? "hide the orb order (H)"
              : "number the orbs in the order to collect them (H)");
}

function toggleHint() {
  if (!level || !level.hasHint) return;
  hintOn = !hintOn;
  applyHint();
  sfx.play("ui");
}

function setOpacity(mesh, opacity) {
  const mat = mesh.material;
  mat.opacity = opacity;
  mat.transparent = opacity < 1;
  mat.depthWrite = opacity >= 1;
  mat.needsUpdate = true;
}

// --- beam --------------------------------------------------------------------

function clearBeam() {
  phase = EDIT;
  for (const part of beamParts) { boardGroup.remove(part); part.material.dispose(); }
  beamParts = [];
  segments = [];
  cum = [0];
  vertexAt = [0];
  result = null;
  front = 0;
  nextVertex = 1;
  bounceStep = 0;
  solved = false;
  missingOrbs = level ? level.orbs.slice() : [];
  for (const mesh of orbMeshes.values()) mesh.material.color.setHex(S.C.orb_off);
  if (goalMesh) goalMesh.material.color.setHex(S.C.exit_off);
}

function clearGhost() {
  for (const part of ghostParts) { boardGroup.remove(part); part.material.dispose(); }
  ghostParts = [];
}

// Leave the finished beam behind, dimmed, while the player re-angles.  Without
// it the evidence vanishes the moment you touch a mirror, and you are left
// comparing the next shot against memory.
function stashGhost() {
  clearGhost();
  beamParts.forEach((part, index) => {
    if (index % 2 === 0 && part.visible) {   // cores only; glow would smear
      part.material.color.setHex(S.C.beam_ghost);
      setOpacity(part, 0.5);
      ghostParts.push(part);
    } else {
      boardGroup.remove(part);
      part.material.dispose();
    }
  });
  beamParts = [];
}

function fire() {
  clearBeam();
  clearGhost();
  const bp = E.beamPoints(level, orient);
  result = bp.result;
  const world = bp.points.map((p) => S.toWorld(p, level.size));

  // Keep one segment per consecutive pair, zero-length ones included, so cum[i]
  // stays the distance to points[i] and the sound triggers line up with the
  // beam's states.
  segments = [];
  for (let i = 0; i + 1 < world.length; i++) {
    segments.push({ a: world[i], b: world[i + 1],
                    length: world[i].distanceTo(world[i + 1]) });
  }
  cum = [0];
  for (const seg of segments) cum.push(cum[cum.length - 1] + seg.length);
  vertexAt = cum.slice();

  // The beam is always the same colour.  It used to turn red when it ran into a
  // block, but the HUD line and the absorb sound already say that, and
  // recolouring the whole run made a near miss look like an error.
  for (const seg of segments) {
    const core = new THREE.Mesh(S.UNIT_BOX, S.basicMaterial(S.C.beam));
    const glow = new THREE.Mesh(S.UNIT_BOX, S.basicMaterial(S.C.beam, 0.16));
    boardGroup.add(core, glow);
    beamParts.push(core, glow);
  }

  phase = FIRING;
  front = 0;
  nextVertex = 1;
  sfx.play("fire");
  updateBeamGeometry();
}

function firePressed() { if (phase !== FIRING) fire(); }

// Show only the travelled part of each segment.
function updateBeamGeometry() {
  segments.forEach((seg, i) => {
    const travelled = front - cum[i];
    const core = beamParts[2 * i], glow = beamParts[2 * i + 1];
    if (travelled <= 0 || seg.length <= 1e-9) {
      core.visible = glow.visible = false;
      return;
    }
    core.visible = glow.visible = true;
    const shown = Math.min(travelled, seg.length);
    const tip = seg.a.clone().lerp(seg.b, shown / seg.length);
    S.setSegment(core, seg.a, tip, CORE);
    S.setSegment(glow, seg.a, tip, GLOW);
  });
}

function advance(dt) {
  if (phase !== FIRING) return;
  front += BEAM_SPEED * dt;
  while (nextVertex < vertexAt.length && vertexAt[nextVertex] <= front) {
    reach(nextVertex);
    nextVertex += 1;
  }
  updateBeamGeometry();
  if (front >= cum[cum.length - 1]) finish();
}

function reach(vertex) {
  const states = result.states;
  if (vertex > states.length) return;
  const cell = states[vertex - 1][0];
  if (level.content(cell) === E.MIRROR) {
    sfx.bounce(bounceStep);
    bounceStep += 1;
  }
  const k = E.key(cell);
  const orb = orbMeshes.get(k);
  if (orb && missingOrbs.some((c) => E.key(c) === k)) {
    // Light it as the front arrives rather than when the shot ends, so a long
    // run reads as a pickup at a time -- and the HUD count and the rising
    // chime track the beam instead of trailing it.
    orb.material.color.setHex(S.C.orb_on);
    missingOrbs = missingOrbs.filter((c) => E.key(c) !== k);
    sfx.gem(level.orbs.length - missingOrbs.length - 1);
  }
}

function finish() {
  phase = DONE;
  front = cum[cum.length - 1];
  updateBeamGeometry();
  const reached = result.outcome === "exit"
                  && E.key(result.end) === E.key(level.exit);
  missingOrbs = E.missing(level, result);
  const gone = new Set(missingOrbs.map(E.key));
  for (const [k, mesh] of orbMeshes)
    mesh.material.color.setHex(gone.has(k) ? S.C.orb_off : S.C.orb_on);
  // reaching the exit is not enough once a level carries orbs
  solved = reached && missingOrbs.length === 0;
  if (solved) {
    goalMesh.material.color.setHex(S.C.exit_on);
    sfx.play("solve");
    if (!completed.has(levelEntry.file)) {
      completed.add(levelEntry.file);
      saveProgress();
    }
  } else if (reached && missingOrbs.length) {
    sfx.play("miss");
  } else if (result.outcome === "block") {
    sfx.play("absorb");
  } else {
    sfx.play("miss");
  }
}

// --- HUD ---------------------------------------------------------------------

function refreshHud() {
  btnFire.textContent = { edit: "FIRE", firing: "FIRING...", done: "FIRE AGAIN" }[phase];
  elLevel.textContent = `${levelEntry.blockLabel} ${levelEntry.place} / ${levelEntry.total}`;

  const tap = onTouch();
  if (phase === DONE && solved) {
    setStatus(tap ? "solved -- the arrows above pick the next one"
                  : "solved -- N for the next level", S.C.start);
  } else if (phase === DONE && missingOrbs.length
             && result.outcome === "exit"
             && E.key(result.end) === E.key(level.exit)) {
    setStatus(`reached the exit, but missed ${count(missingOrbs.length, "orb")}`,
              S.C.beam_dead);
  } else if (phase === DONE && result.outcome === "block") {
    setStatus("the beam hit a block", S.C.beam_dead);
  } else if (phase === DONE) {
    setStatus("the beam left by the wrong face", S.C.beam_dead);
  } else if (selected === null) {
    const n = level.mirrors.length;
    let hint = tap ? "-- tap one, then the angle arrows"
                   : "-- click one, then A/D to cycle";
    if (n > 18) {
      hint = tap ? "-- most are decoys; slice isolates a layer"
                 : "-- most are decoys; X/Y/Z isolates a layer";
    }
    setStatus(`${count(n, "mirror")} ${hint}`, null);
  } else {
    setStatus(tap ? "the angle arrows turn it     FIRE to shoot"
                  : "A/D or arrows cycle the angle     SPACE to fire", null);
  }

  // The frame colour says what the angle is, so no readout is needed here.
  elMirror.textContent = ghostParts.length ? "dim beam = your last shot" : "";

  const bits = [`${count(turned.size, "mirror")} turned`];
  if (level.orbs.length) {
    const total = level.orbs.length;
    bits.push(`orbs ${total - missingOrbs.length}/${total}`);
  }
  if (sliceAxis !== null) bits.push(`slice ${"xyz"[sliceAxis]}=${sliceIndex}`);
  if (completed.has(levelEntry.file)) bits.push("solved");
  // Joined with a comma, not a run of spaces: HTML collapses consecutive
  // whitespace to one, so the readouts ran together as "3 mirrors turned
  // orbs 1/4". The desktop build can space them because its text is drawn,
  // not laid out by a browser.
  elRight.textContent = bits.join(", ");

  syncControlBar();
}

const count = (n, noun) => `${n} ${noun}${n === 1 ? "" : "s"}`;

// A phone has no A/D or SPACE, so the HUD names the on-screen controls instead.
// Matched by CSS on the static help lines; this is for the ones built in JS.
const COARSE = window.matchMedia("(hover: none)");
const onTouch = () => COARSE.matches;
if (COARSE.addEventListener) {
  COARSE.addEventListener("change", () => { if (screenMode === PLAY) refreshHud(); });
}

function setStatus(text, colour) {
  elStatus.textContent = text;
  elStatus.style.color = colour === null ? "" : "#" + colour.toString(16).padStart(6, "0");
}

function syncControlBar() {
  for (const btn of document.querySelectorAll("[data-angle]")) {
    btn.disabled = selected === null;
  }
  for (const btn of document.querySelectorAll("[data-layer]")) {
    btn.disabled = sliceAxis === null;
  }
  for (const btn of document.querySelectorAll("[data-axis]")) {
    const axis = btn.dataset.axis;
    const on = axis === "all" ? sliceAxis === null : "xyz".indexOf(axis) === sliceAxis;
    btn.classList.toggle("lm-on", on);
  }
}

// --- levels ------------------------------------------------------------------

const LEVELS_BASE = new URL("./levels/", import.meta.url);

async function loadCatalogue() {
  // no-store so reordering or adding levels shows up without a hard refresh
  const manifest = await (await fetch(new URL("manifest.json", LEVELS_BASE),
                                      { cache: "no-store" })).json();
  for (const block of manifest.blocks) {
    const loaded = await Promise.all(block.files.map(async (file) => {
      try {
        // no-cache, not the default: level files are edited in place, so a
        // browser holding main/01.json from a previous visit would happily
        // serve the old puzzle under the new name.  This revalidates against
        // the ETag -- a 304 when nothing changed, fresh content when it did.
        const data = await (await fetch(new URL(file, LEVELS_BASE),
                                        { cache: "no-cache" })).json();
        return { file, level: E.levelFromJSON(data, file) };
      } catch (err) {
        console.warn("laser maze: skipping " + file, err);
        return null;
      }
    }));
    const good = loaded.filter(Boolean);
    good.forEach((entry, i) => {
      catalogue.push({
        file: entry.file,
        level: entry.level,
        blockKey: block.key,
        blockTitle: block.title,
        blockLabel: block.label,
        place: i + 1,
        total: good.length,
      });
    });
  }
}

function firstUnsolved() {
  const i = catalogue.findIndex((entry) => !completed.has(entry.file));
  return i === -1 ? 0 : i;
}

let index = 0;
let baseTitleAt = 0;   // what the title screen shows when nothing is hovered
let titleAt = -1;      // what it is showing right now

function mountLevel(entry) {
  // A hint is asked for about the puzzle in front of you, so it does not carry
  // over to the next one.  Re-mounting the same level keeps it, so Reset does
  // not take the hint away from someone still working on that board.
  if (entry !== levelEntry) hintOn = false;
  levelEntry = entry;
  level = entry.level;
  orient = E.startingOrientation(level);
  turned.clear();
  sliceAxis = null;
  sliceIndex = 0;
  selected = null;
  hovered = null;
  buildScene();
  clearGhost();
  clearBeam();
  frameCamera();
}

function loadLevel(next) {
  index = ((next % catalogue.length) + catalogue.length) % catalogue.length;
  titleAt = index;
  mountLevel(catalogue[index]);
  refreshHud();
}

// Hovering a tile puts that level on the title screen.  A line of text could
// only ever list the size and the mirror count; showing the actual box says the
// same thing and more, without giving away how many of the mirrors matter.
function previewLevel(at) {
  if (screenMode !== TITLE || at === titleAt || !catalogue[at]) return;
  titleAt = at;
  mountLevel(catalogue[at]);
}

function openLevel(next) {
  unlockAudio();
  loadLevel(next);
  screenMode = PLAY;
  syncScreen();
  sfx.play("ui");
}

function syncScreen() {
  const onTitle = screenMode === TITLE;
  // "" rather than a value: the title screen's display mode is a layout
  // decision and belongs to the stylesheet, which switches it by breakpoint.
  titleUI.style.display = onTitle ? "" : "none";
  playUI.style.display = onTitle ? "none" : "block";
  // Lay the screen out first: the title framing is measured off the grid, so it
  // has to be on the page and sized before the camera is placed.
  if (onTitle) renderTiles();
  else refreshHud();
  frameCamera();
  applySlice();
  applyHint();
}

// --- title screen ------------------------------------------------------------

const tiles = [];

function buildTitle() {
  elBlocks.innerHTML = "";
  tiles.length = 0;
  const seen = new Set();
  for (const entry of catalogue) {
    if (seen.has(entry.blockKey)) continue;
    seen.add(entry.blockKey);

    const wrapDiv = document.createElement("div");
    wrapDiv.className = "lm-block";
    const h = document.createElement("div");
    h.className = "lm-block-title lm-col-" + entry.blockKey;
    h.textContent = entry.blockTitle;
    wrapDiv.appendChild(h);

    // How many tiles fit per row is left to CSS, so adding levels costs a row
    // rather than needing anything changed here.
    const grid = document.createElement("div");
    grid.className = "lm-grid";
    for (let i = 0; i < catalogue.length; i++) {
      if (catalogue[i].blockKey !== entry.blockKey) continue;
      const at = i;
      const tile = document.createElement("button");
      tile.className = "lm-tile";
      tile.type = "button";
      tile.textContent = String(catalogue[i].place);
      tile.addEventListener("click", () => openLevel(at));
      tile.addEventListener("pointerenter", () => previewLevel(at));
      tile.addEventListener("pointerleave", () => previewLevel(baseTitleAt));
      tile.addEventListener("focus", () => previewLevel(at));
      tile.addEventListener("blur", () => previewLevel(baseTitleAt));
      grid.appendChild(tile);
      tiles[at] = tile;
    }
    wrapDiv.appendChild(grid);
    elBlocks.appendChild(wrapDiv);
  }
  layoutGrids();
}

// How many tiles go on a row, per block.  Filling every row to the brim is the
// obvious rule and the wrong one: a phone fits seven 42px tiles, so ten levels
// come out as 7 + 3 while the six custom ones sit in a tidy single row, and the
// two blocks look unrelated.  Same row count, spread evenly, reads far better
// -- 5 + 5.  Recomputed on resize, so it holds at any width and any level count.
function layoutGrids() {
  const root = getComputedStyle(document.documentElement);
  const tile = parseFloat(root.getPropertyValue("--lm-tile")) || 56;
  const gap = parseFloat(root.getPropertyValue("--lm-gap")) || 8;
  const avail = elBlocks.clientWidth || window.innerWidth;
  const maxCols = Math.max(1, Math.floor((avail + gap) / (tile + gap)));
  for (const grid of document.querySelectorAll(".lm-grid")) {
    const n = grid.children.length;
    if (!n) continue;
    const rows = Math.ceil(n / maxCols);
    grid.style.setProperty("--cols", Math.ceil(n / rows));
  }
}

function renderTiles() {
  for (let i = 0; i < catalogue.length; i++) {
    if (tiles[i]) tiles[i].classList.toggle("lm-solved", completed.has(catalogue[i].file));
  }
  showProgress();
}

function showProgress() {
  const byBlock = new Map();
  for (const entry of catalogue) {
    const row = byBlock.get(entry.blockKey) || { title: entry.blockTitle, n: 0, done: 0 };
    row.n += 1;
    if (completed.has(entry.file)) row.done += 1;
    byBlock.set(entry.blockKey, row);
  }
  // Comma-separated: at wide spacing the two counts read as one run-on number.
  elTitleStatus.textContent = [...byBlock.values()]
    .map((row) => `${row.title.toLowerCase()}: ${row.done} of ${row.n} solved`)
    .join(", ");
}

function toMenu() {
  screenMode = TITLE;
  selected = null;
  baseTitleAt = titleAt = index;   // keep showing whatever was just being played
  syncScreen();
  sfx.play("ui");
}

// --- pointer -----------------------------------------------------------------

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const pointers = new Map();
let downPos = null;
let dragged = false;
let pinchDist = 0;

function pickCell(x, y) {
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.x = ((x - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((y - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(hitboxes, false);
  return hits.length ? hits[0].object.userData.cellKey : null;
}

renderer.domElement.addEventListener("pointerdown", (e) => {
  unlockAudio();
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  renderer.domElement.setPointerCapture(e.pointerId);
  if (pointers.size === 2) {
    const pts = [...pointers.values()];
    pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    return;
  }
  downPos = { x: e.clientX, y: e.clientY };
  dragged = false;
});

renderer.domElement.addEventListener("pointermove", (e) => {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (pointers.size === 2) {           // pinch zoom
    const pts = [...pointers.values()];
    const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (pinchDist > 0) camRadius = clampRadius(camRadius * (pinchDist / d));
    pinchDist = d;
    return;
  }

  if (downPos && pointers.has(e.pointerId)) {
    const dx = e.clientX - downPos.x, dy = e.clientY - downPos.y;
    // Drag turns the box, so a mirror only toggles when press and release land
    // on the same cell without the pointer wandering.
    if (!dragged && Math.hypot(dx, dy) > S.DRAG_LIMIT) dragged = true;
    if (dragged) {
      camTheta -= e.movementX * 0.007;
      camPhi = Math.min(Math.PI - 0.05, Math.max(0.05, camPhi - e.movementY * 0.007));
    }
    return;
  }

  if (screenMode === PLAY) {
    const cellKey = pickCell(e.clientX, e.clientY);
    if (cellKey !== hovered) { hovered = cellKey; paintMirrors(); }
  }
});

function endPointer(e) {
  const wasDown = downPos && pointers.size === 1;
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinchDist = 0;
  if (!wasDown) { downPos = null; return; }

  if (!dragged && screenMode === PLAY) {
    // One mirror, two clicks: the first picks it up, the second turns it.
    // Clicking anywhere else puts it down again, so returning to a mirror you
    // used earlier always selects before it turns rather than turning at once.
    const cellKey = pickCell(e.clientX, e.clientY);
    if (cellKey === null) {
      if (selected !== null) {
        selected = null;
        paintMirrors();
        refreshHud();
      }
    } else {
      if (cellKey === selected) cycle(cellKey, e.shiftKey ? -1 : 1);
      else { selected = cellKey; sfx.play("ui"); }
      paintMirrors();
      refreshHud();
    }
  }
  downPos = null;
  dragged = false;
}
renderer.domElement.addEventListener("pointerup", endPointer);
renderer.domElement.addEventListener("pointercancel", endPointer);

function clampRadius(r) { return Math.min(200, Math.max(3, r)); }

renderer.domElement.addEventListener("wheel", (e) => {
  e.preventDefault();
  camRadius = clampRadius(camRadius * (e.deltaY > 0 ? 1.1 : 1 / 1.1));
}, { passive: false });

function paintMirrors() {
  for (const [cellKey, slot] of mirrorSlots) {
    if (sliceAxis !== null && slot.cell[sliceAxis] !== sliceIndex) continue;
    const colour = cellKey === selected ? S.C.mirror_sel
                 : cellKey === hovered ? S.C.mirror_hot
                 : S.C.plate;
    slot.plate.material.color.setHex(colour);
  }
}

// --- keyboard ----------------------------------------------------------------

window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;

  if (screenMode === TITLE) {
    if (k === "Enter" || k === " ") {
      e.preventDefault();
      openLevel(firstUnsolved());
    }
    return;
  }

  const target = selected || hovered;
  if (k === "m") { toMenu(); return; }
  if (k === "h") { unlockAudio(); toggleHint(); refreshHud(); return; }
  if (k === " ") { e.preventDefault(); unlockAudio(); firePressed(); }
  else if (k === "r") { unlockAudio(); loadLevel(index); sfx.play("ui"); }
  else if (k === "n") { unlockAudio(); loadLevel(index + 1); sfx.play("ui"); }
  else if (k === "p") { unlockAudio(); loadLevel(index - 1); sfx.play("ui"); }
  else if (k === "x" || k === "y" || k === "z") {
    sliceAxis = "xyz".indexOf(k);
    sliceIndex = 0;
    applySlice();
  } else if (k === "0") {
    sliceAxis = null;
    applySlice();
  } else if (k === "Tab" && level.mirrors.length) {
    e.preventDefault();
    const order = level.mirrors.map(E.key);
    const at = order.indexOf(selected);
    selected = order[(at + 1) % order.length];
    paintMirrors();
    sfx.play("ui");
  } else if (k === "ArrowRight" || k === "d" || k === "ArrowUp" || k === "w") {
    e.preventDefault();
    if (target) cycle(target, 1);
  } else if (k === "ArrowLeft" || k === "a" || k === "ArrowDown" || k === "s") {
    e.preventDefault();
    if (target) cycle(target, -1);
  } else if (k in LAYER_KEYS && sliceAxis !== null) {
    const extent = level.size[sliceAxis];
    sliceIndex = ((sliceIndex + LAYER_KEYS[k]) % extent + extent) % extent;
    applySlice();
  } else if ("123456".includes(k)) {
    if (target) setOrientation(target, E.ORIENTATIONS[parseInt(k, 10) - 1]);
  } else {
    return;
  }
  paintMirrors();
  refreshHud();
});

// --- on-screen controls ------------------------------------------------------

function bindControls() {
  btnFire.addEventListener("click", () => { unlockAudio(); firePressed(); refreshHud(); });
  btnSound.addEventListener("click", toggleMute);
  $("lm-btn-menu").addEventListener("click", toMenu);
  btnHint.addEventListener("click", () => { unlockAudio(); toggleHint(); });
  $("lm-btn-reset").addEventListener("click", () => {
    unlockAudio(); loadLevel(index); sfx.play("ui");
  });
  $("lm-btn-prev").addEventListener("click", () => { loadLevel(index - 1); sfx.play("ui"); });
  $("lm-btn-next").addEventListener("click", () => { loadLevel(index + 1); sfx.play("ui"); });

  for (const btn of document.querySelectorAll("[data-angle]")) {
    btn.addEventListener("click", () => {
      unlockAudio();
      if (selected) { cycle(selected, Number(btn.dataset.angle)); paintMirrors(); refreshHud(); }
    });
  }
  for (const btn of document.querySelectorAll("[data-axis]")) {
    btn.addEventListener("click", () => {
      const axis = btn.dataset.axis;
      sliceAxis = axis === "all" ? null : "xyz".indexOf(axis);
      sliceIndex = 0;
      applySlice();
      paintMirrors();
      refreshHud();
    });
  }
  for (const btn of document.querySelectorAll("[data-layer]")) {
    btn.addEventListener("click", () => {
      if (sliceAxis === null) return;
      const extent = level.size[sliceAxis];
      const step = Number(btn.dataset.layer);
      sliceIndex = ((sliceIndex + step) % extent + extent) % extent;
      applySlice();
      paintMirrors();
      refreshHud();
    });
  }
}

// --- frame -------------------------------------------------------------------

let last = performance.now();

function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (screenMode === TITLE) {
    // idle spin, but yield the moment the player grabs the box
    if (!pointers.size) camTheta += (SPIN_SPEED * Math.PI / 180) * dt;
  } else {
    const before = phase;
    advance(dt);
    if (before !== phase) refreshHud();
  }
  updateCamera();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

// --- boot --------------------------------------------------------------------

async function boot() {
  btnSound.textContent = sfx.muted ? "Sound: off" : "Sound: on";
  bindControls();
  await loadCatalogue();
  if (!catalogue.length) {
    elTitleStatus.textContent = "no levels found in levels/ -- check manifest.json";
    return;
  }
  buildTitle();
  loadLevel(firstUnsolved());
  baseTitleAt = index;
  screenMode = TITLE;
  syncScreen();
  resize();
  requestAnimationFrame(tick);
}

boot();
