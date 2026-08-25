// Shared 3D scenery -- a port of the desktop game's scene3d.py.
//
// Two notes carried over from there.  Every beam segment and box edge is
// axis-aligned, so segments are built by scaling a cube along one axis rather
// than rotating it to look at a point -- which sidesteps the degenerate-up case
// for vertical runs.  And mirror quads use an exact mesh cut from the unit cube
// rather than a scaled quad, so the plane meets the cell's edges the way the
// physics says it does.
//
// Materials are unlit (MeshBasicMaterial) on purpose: the desktop game draws
// flat-shaded entities, and the palette below does all the work of telling the
// pieces apart, so shading them would only shift the colours.

import * as THREE from "three";
import * as E from "./engine.js";

// A mirror's true 45-degree plane fills its whole cell -- one unit along the
// free axis, a face diagonal across.  Drawn at full size the plates crowd each
// other and neighbouring parallel mirrors visually merge, so they are drawn
// smaller than they really are.  This is presentation only; the physics is
// unchanged.
//
// A mirror is drawn as a hollow frame -- coloured by the angle -- with a
// translucent glass plate filling the opening.  Frame and plate share a depth
// so the border reads as the edge of the pane rather than a lip standing proud
// of it, and the border sits close to the outer edge.
export const MIRROR_SPAN = 0.62;        // outer edge of the frame
export const MIRROR_INNER = 0.55;       // inner edge; the gap between is the border
export const FRAME_THICKNESS = 0.070;   // frame and plate are the same depth, so the
export const PLATE_THICKNESS = 0.066;   // border reads as part of the pane, not a lip
export const PLATE_OVERLAP = 0.012;     // around it -- the small difference only stops
export const PLATE_ALPHA = 0.62;        // the overlap z-fighting

// How far the pointer may travel between press and release and still count as a
// click rather than a camera drag, in pixels.
export const DRAG_LIMIT = 6;

export const PALETTE = {
  mirror: 0x7dd3fc,
  plate: 0xcfe3f2,        // pale glass, so the coloured frame reads against it
  mirror_hot: 0xe0f2fe,
  mirror_sel: 0xfde68a,
  block: 0x4a5a78,
  // orbs the beam must collect, in the exit's two states: an orb is a second
  // thing the beam has to land on, so it reads as one -- dark until the beam
  // arrives, then lit
  orb_off: 0x6b5f3a,
  orb_on: 0xfcbf3e,
  beam: 0xfcbf3e,
  beam_dead: 0xef5350,
  beam_ghost: 0x7a5f24,
  // One frame colour per angle, so a mirror's whole state is readable from
  // colour alone rather than just which axis it passes.  Walking the hue wheel
  // in orientation order leaves each family (the pair sharing a passed axis) on
  // neighbouring hues: warm = z passes, green = y passes, cool = x passes.
  // Amber, emerald and pale blue are avoided -- those are the beam, the entry
  // marker and the glass itself.
  "angle_xy+": 0xfb7185,  // rose
  "angle_xy-": 0xfb923c,  // orange
  "angle_xz+": 0xbef264,  // lime
  "angle_xz-": 0x2dd4bf,  // teal
  "angle_yz+": 0x60a5fa,  // blue
  "angle_yz-": 0xc084fc,  // purple
  start: 0x4ade80,
  exit_on: 0xfcbf3e,
  exit_off: 0x6b5f3a,
  grid: 0x2f3950,
  dot: 0x171c28,          // #222a3a at 50% over the background, pre-blended
  ghost: 0x38425c,
  hint: 0x5b6478,
  bg: 0x0d0f16,
};
export const C = PALETTE;

export function orientationColour(orientation) {
  return PALETTE["angle_" + orientation];
}

// Grid cell (or a port just outside it) to a world position, box centred.
export function toWorld(cell, size) {
  return new THREE.Vector3(
    cell[0] - (size[0] - 1) / 2,
    cell[1] - (size[1] - 1) / 2,
    cell[2] - (size[2] - 1) / 2
  );
}

// --- mirror geometry ---------------------------------------------------------

function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1],
          a[2] * b[0] - a[0] * b[2],
          a[0] * b[1] - a[1] * b[0]];
}

const CORNER_SIGNS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];

// The 8 corners of a slab cut along a cell's 45-degree plane.
//
// The plane's normal has one zero component; that axis lies in the plane and
// spans one cell, while the perpendicular in-plane direction spans the cell's
// face diagonal.  Taking those two as the quad's axes puts the corners on four
// corners of the cell.  Returns [front four, back four].
function planeCorners(orientation, span, thickness) {
  const normal = E.NORMALS[orientation];
  const free = [0, 0, 0];
  free[normal.indexOf(0)] = 1;                 // the axis the beam passes along
  const half = free.map((v) => (v / 2) * span);
  const diag = cross(normal, free).map((v) => (v / 2) * span);
  // normal has exactly two non-zero components, so its length is sqrt(2)
  const offset = normal.map((v) => (v / Math.SQRT2) * (thickness / 2));

  const corner = (sf, ss, sn) => [
    sf * half[0] + ss * diag[0] + sn * offset[0],
    sf * half[1] + ss * diag[1] + sn * offset[1],
    sf * half[2] + ss * diag[2] + sn * offset[2],
  ];
  return [CORNER_SIGNS.map((s) => corner(s[0], s[1], 1)),
          CORNER_SIGNS.map((s) => corner(s[0], s[1], -1))];
}

function geometryFromQuads(verts, quads) {
  const pos = [];
  for (const q of quads) {
    const a = verts[q[0]], b = verts[q[1]], c = verts[q[2]], d = verts[q[3]];
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    pos.push(a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

// A solid slab on the cell's 45-degree plane -- the glass pane.
//
// A slab rather than a flat quad because a flat quad disappears when you orbit
// round to look at it edge-on, which in a puzzle about angling mirrors is
// exactly the view you keep wanting.
export function mirrorGeometry(orientation, thickness = PLATE_THICKNESS,
                               span = MIRROR_SPAN) {
  const fb = planeCorners(orientation, span, thickness);
  const quads = [[0, 1, 2, 3], [4, 5, 6, 7],                            // faces
                 [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]; // rim
  return geometryFromQuads(fb[0].concat(fb[1]), quads);
}

// A hollow ring on the same plane -- the frame the pane sits in.
//
// Sixteen corners: outer and inner boundaries, each at the front and back of
// the frame's depth.  The four bands are the front face, the back face, the
// outer wall and the inner wall.
export function mirrorFrameGeometry(orientation, thickness = FRAME_THICKNESS,
                                    span = MIRROR_SPAN, inner = MIRROR_INNER) {
  const outer = planeCorners(orientation, span, thickness);
  const innerC = planeCorners(orientation, inner, thickness);
  const verts = outer[0].concat(innerC[0], outer[1], innerC[1]);
  const of = 0, inf = 4, ob = 8, ib = 12;      // index of each group's first

  const quads = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    quads.push([of + i, of + j, inf + j, inf + i]);   // front face
    quads.push([ob + i, ob + j, ib + j, ib + i]);     // back face
    quads.push([of + i, of + j, ob + j, ob + i]);     // outer wall
    quads.push([inf + i, inf + j, ib + j, ib + i]);   // inner wall
  }
  return geometryFromQuads(verts, quads);
}

// Every angle's geometry is built once and shared -- unlike Ursina, Three.js
// instances a geometry across meshes rather than reparenting it.
const FRAME_GEO = {}, PLATE_GEO = {};
for (const o of E.ORIENTATIONS) {
  FRAME_GEO[o] = mirrorFrameGeometry(o);
  PLATE_GEO[o] = mirrorGeometry(o, PLATE_THICKNESS, MIRROR_INNER + PLATE_OVERLAP);
}
export const frameGeometry = (o) => FRAME_GEO[o];
export const plateGeometry = (o) => PLATE_GEO[o];

// --- simple shapes -----------------------------------------------------------

export const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
// Orbs. Low segment counts on purpose: there are only ever a handful, and
// they read as spheres at this size without the extra triangles.
export const UNIT_SPHERE = new THREE.SphereGeometry(1, 16, 12);
const SPHERE = new THREE.SphereGeometry(0.5, 20, 14);

// --- orb hint labels ---------------------------------------------------------

// The number pinned to an orb when the hint is on: black on a pale disc,
// drawn to a canvas and hung on a camera-facing sprite.  A sprite rather than
// anything in the scene proper because the numeral has to stay square-on
// however the box is turned, and the disc because a bare black numeral would
// disappear against a dark orb and a pale one against a lit orb.
const LABEL_PX = 128;                     // canvas resolution, not world size
export const LABEL_SIZE = 0.55;           // world units across, in a 5-cell box
export const LABEL_LIFT = 0.34;           // clear of the orb, so it hides nothing

// A bigger box is framed from further back, so a label of fixed world size
// would shrink on screen as the levels grow -- unreadable by 8^3.  Growing it
// with the box instead keeps every level's labels the same size to look at.
export function labelScale(size) {
  return Math.max(size[0], size[1], size[2]) / 5;
}

export function orbLabel(n) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = LABEL_PX;
  const g = canvas.getContext("2d");
  const mid = LABEL_PX / 2;

  g.beginPath();
  g.arc(mid, mid, mid - 7, 0, Math.PI * 2);
  g.fillStyle = "#f4f7fb";
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = "#0b0d12";
  g.stroke();

  const text = String(n);
  g.fillStyle = "#0b0d12";
  g.font = `700 ${text.length > 1 ? 60 : 82}px 'Space Grotesk', system-ui, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, mid, mid + 3);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;   // no mip chain; it is already small
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    // A hint you cannot see is not a hint, so the labels draw over the box
    // rather than getting lost behind a mirror in front of them.
    depthTest: false,
    depthWrite: false,
  }));
  sprite.renderOrder = 10;
  sprite.scale.setScalar(LABEL_SIZE);
  return sprite;
}

export function basicMaterial(colour, opacity = 1) {
  return new THREE.MeshBasicMaterial({
    color: colour,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity >= 1,
  });
}

// A cube stretched between two axis-aligned points.
export function axisSegment(a, b, thickness, colour, opacity = 1) {
  const mesh = new THREE.Mesh(UNIT_BOX, basicMaterial(colour, opacity));
  setSegment(mesh, a, b, thickness);
  return mesh;
}

export function setSegment(mesh, a, b, thickness) {
  const scale = [thickness, thickness, thickness];
  const axes = ["x", "y", "z"];
  for (let i = 0; i < 3; i++) {
    const extent = Math.abs(a[axes[i]] - b[axes[i]]);
    if (extent > 1e-9) scale[i] = extent;
  }
  mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

export function sphere(colour, diameter) {
  const mesh = new THREE.Mesh(SPHERE, basicMaterial(colour));
  mesh.scale.setScalar(diameter);
  return mesh;
}

// The 12 edges of the play volume.
export function wireBox(size, thickness = 0.035) {
  const group = new THREE.Group();
  const lo = toWorld([-0.5, -0.5, -0.5], size);
  const hi = toWorld([size[0] - 0.5, size[1] - 0.5, size[2] - 0.5], size);
  const axes = ["x", "y", "z"];
  for (let axis = 0; axis < 3; axis++) {
    const others = [0, 1, 2].filter((i) => i !== axis);
    for (const a of [lo, hi]) {
      for (const b of [lo, hi]) {
        const start = new THREE.Vector3(), end = new THREE.Vector3();
        start[axes[others[0]]] = end[axes[others[0]]] = a[axes[others[0]]];
        start[axes[others[1]]] = end[axes[others[1]]] = b[axes[others[1]]];
        start[axes[axis]] = lo[axes[axis]];
        end[axes[axis]] = hi[axes[axis]];
        group.add(axisSegment(start, end, thickness, C.grid, 0.55));
      }
    }
  }
  return group;
}

const CUBE_CORNERS = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
                      [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
const CUBE_FACES = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4],
                    [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];

// A faint dot in every empty cell, so the volume reads as a volume.
//
// All of them share one geometry.  One mesh per cell meant 294 separate draws
// in a 7x7x7 box, and because each was translucent the renderer had to
// depth-sort the lot every time the camera moved -- which is exactly when the
// frame rate fell over.  Merged and opaque it is a single draw call with no
// sorting; the colour is the old dot blended against the background so it looks
// the same as the translucent version did.
export function cellDots(level, scale = 0.055) {
  const pos = [];
  const half = scale / 2;
  for (const cell of level.allCells()) {
    if (level.content(cell) !== E.EMPTY) continue;
    const base = toWorld(cell, level.size);
    const verts = CUBE_CORNERS.map((c) => [base.x + c[0] * half,
                                           base.y + c[1] * half,
                                           base.z + c[2] * half]);
    for (const f of CUBE_FACES) {
      const a = verts[f[0]], b = verts[f[1]], c = verts[f[2]], d = verts[f[3]];
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      pos.push(a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    }
  }
  if (!pos.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return new THREE.Mesh(geo, basicMaterial(C.dot));
}

// Green entry (with a stub showing which way it points) and the gold exit.
export function portMarkers(level) {
  const size = level.size;
  const startPos = toWorld(level.start[0], size);
  const stepDir = E.DIRS[level.start[1]];
  const tip = startPos.clone().add(
    new THREE.Vector3(stepDir[0], stepDir[1], stepDir[2]).multiplyScalar(0.75));

  const entry = sphere(C.start, 0.30);
  entry.position.copy(startPos);
  const stub = axisSegment(startPos, tip, 0.06, C.start);
  const goal = sphere(C.exit_off, 0.34);
  goal.position.copy(toWorld(level.exit, size));
  return { entry, stub, goal };
}

// Free a subtree's geometries and materials before dropping it.
export function disposeTree(root) {
  root.traverse((node) => {
    // Orb hint labels are sprites, and each owns a canvas texture that nothing
    // else shares.  Levels are torn down and rebuilt every time you change
    // one, so leaving these behind would leak a texture per orb per level.
    if (node.isSprite) {
      if (node.material) {
        if (node.material.map) node.material.map.dispose();
        node.material.dispose();
      }
      return;
    }
    if (!node.isMesh) return;
    if (node.geometry && node.geometry.userData.shared !== true
        && node.geometry !== UNIT_BOX && node.geometry !== SPHERE
        && !Object.values(FRAME_GEO).includes(node.geometry)
        && !Object.values(PLATE_GEO).includes(node.geometry)) {
      node.geometry.dispose();
    }
    if (node.material) node.material.dispose();
  });
}
