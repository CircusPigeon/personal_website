// Vehicle colors (brightened for the web renderer). The player car is white;
// every other color (including red) is a regular car.
export const COLORS = {
  white:     0xffffff,   // player car (pure white, the goal)
  red:       0xe85555,
  lightblue: 0x7fd0ff,
  orange:    0xf0993f,
  yellow:    0xf2d24a,
  green:     0x66d166,
  purple:    0xa877e0,
  pink:      0xe895b8,
  blue:      0x5a82e6,
  teal:      0x46c4ba,
  tan:       0xdca878,   // warm sandy beige
  gray:      0x97a4bc,   // cool slate (clearly distinct from the warm tan)
  olive:     0xa0a052,
  brown:     0xb05a54,   // maroon-ish
  black:     0x232a48,   // dark navy
};

export function colorFor(name) {
  return name in COLORS ? COLORS[name] : 0xcccccc;
}
