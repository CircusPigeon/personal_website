// Pure game logic, ported from the desktop game's game/board.py.
// No solver needed at runtime: puzzles are pre-generated and pre-verified;
// the web game only validates moves and detects the win.

export const AXES = ["x", "y", "z"];

export class Car {
  constructor(id, color, length, axis, anchor, isPlayer = false) {
    this.id = id;
    this.color = color;
    this.length = length;
    this.axis = axis;            // "x" | "y" | "z"
    this.anchor = anchor.slice(); // [x, y, z]
    this.isPlayer = isPlayer;
  }

  cells() {
    const ai = AXES.indexOf(this.axis);
    const out = [];
    for (let i = 0; i < this.length; i++) {
      const c = this.anchor.slice();
      c[ai] += i;
      out.push(c);
    }
    return out;
  }

  moved(delta) {
    const ai = AXES.indexOf(this.axis);
    const a = this.anchor.slice();
    a[ai] += delta;
    return new Car(this.id, this.color, this.length, this.axis, a, this.isPlayer);
  }

  clone() {
    return new Car(this.id, this.color, this.length, this.axis, this.anchor, this.isPlayer);
  }
}

function key(cell) {
  return cell[0] + "," + cell[1] + "," + cell[2];
}

export class Board {
  constructor(size, exitFace, exitCell, cars) {
    this.size = size;
    this.exitFace = exitFace;      // "+x"
    this.exitCell = exitCell;      // [ey, ez]
    this.cars = cars;              // Car[]
  }

  car(id) {
    return this.cars.find((c) => c.id === id);
  }

  occupied() {
    const occ = new Map();
    for (const c of this.cars) for (const cell of c.cells()) occ.set(key(cell), c.id);
    return occ;
  }

  inBounds(cell) {
    return cell.every((v) => v >= 0 && v < this.size);
  }

  canMove(cid, delta) {
    const car = this.car(cid);
    const newCar = car.moved(delta);
    const newCells = newCar.cells();
    const oldSet = new Set(car.cells().map(key));
    const occ = this.occupied();

    if (newCells.every((c) => this.inBounds(c))) {
      for (const cell of newCells) {
        const k = key(cell);
        if (oldSet.has(k)) continue;
        if (occ.has(k)) return false;
      }
      return true;
    }
    // Out of bounds is only legal if the player is exiting.
    if (!car.isPlayer) return false;
    return this._exitLegal(newCar);
  }

  apply(cid, delta) {
    const car = this.car(cid);
    const movedCar = car.moved(delta);
    const newCars = this.cars.map((c) => (c.id === cid ? movedCar : c));
    return new Board(this.size, this.exitFace, this.exitCell, newCars);
  }

  isWon() {
    const p = this.cars.find((c) => c.isPlayer);
    return p ? this._fullyExited(p) : false;
  }

  _exitLegal(car) {
    if (this.exitFace !== "+x" || car.axis !== "x") return false;
    const [ey, ez] = this.exitCell;
    for (const cell of car.cells()) {
      if (cell[1] !== ey || cell[2] !== ez) return false;
      if (cell[0] < 0) return false;
    }
    return true;
  }

  _fullyExited(car) {
    if (this.exitFace !== "+x" || car.axis !== "x") return false;
    return car.cells().every((cell) => cell[0] >= this.size);
  }
}

// Build a Board from a level JSON object (same schema as the desktop game).
export function boardFromJSON(d) {
  const cars = d.cars.map(
    (c) => new Car(c.id, c.color, c.length, c.axis, c.anchor, !!c.is_player)
  );
  return new Board(d.size, d.exit_face, d.exit_cell, cars);
}
