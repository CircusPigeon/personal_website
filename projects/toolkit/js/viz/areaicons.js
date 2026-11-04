// A small line drawing for each area, on a 32 × 32 grid, drawn in the area's colour.

const dot = (x, y, r = 2.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;

export const AREA_ICONS = {
  prob: `<rect x="5" y="5" width="22" height="22" rx="5"/>${dot(11, 11)}${dot(16, 16)}${dot(21, 21)}`,
  conc: `<path d="M3 26C10 26 11 6 16 6s6 20 13 20"/><path d="M22.5 26v-6M25.5 26v-2.5"/>`,
  stat: `<path d="M3 26h26" opacity="0.4"/><path d="M3 26C8 26 9 8 12.5 8S17 26 22 26"/><path d="M10 26C15 26 16 11 19.5 11S24 26 29 26" opacity="0.55"/>`,
  asym: `<path d="M4 5v22h24"/><path d="M4 27c11 0 18-7 22-20"/><path d="M4 27l22-8"/>`,
  graph: `<path d="M8 9l15-2M8 9l4 15M23 7l2 15M12 24l13-2M8 9l17 13"/>${dot(8, 9, 2.8)}${dot(23, 7, 2.8)}${dot(12, 24, 2.8)}${dot(25, 22, 2.8)}`,
  four: `<path d="M3 16c4-12 8-12 13 0s9 12 13 0"/><path d="M3 16h26" opacity="0.4"/>`,
  algebra: `<path d="M4 25C10 3 20 31 28 7"/>${dot(7.5, 17)}${dot(16, 16)}${dot(24.5, 15)}`,
  alg: `<path d="M4 16h9l12-9M13 16l12 9"/><path d="M20 6h6v6M20 26h6v-6"/>`,
  ds: `<rect x="4" y="5" width="9" height="6" rx="1.5"/><rect x="4" y="13" width="9" height="6" rx="1.5"/><rect x="4" y="21" width="9" height="6" rx="1.5"/><path d="M13 8h6M13 24h6M23 24h3"/>${dot(21, 8)}${dot(21, 24)}${dot(27.5, 24)}`,
  geom: `<circle cx="16" cy="16" r="12"/><path d="M16 4l10.4 18H5.6z"/>`,
  opt: `<path d="M6 22l4-14 14-2 3 13-12 8z"/><path d="M15 27l9-21" opacity="0.4"/>${dot(24, 6, 2.8)}`,
  models: `<circle cx="16" cy="16" r="10"/>${dot(16, 6, 2.9)}${dot(24.66, 11, 2.9)}${dot(24.66, 21, 2.9)}${dot(16, 26, 2.9)}${dot(7.34, 21, 2.9)}${dot(7.34, 11, 2.9)}`,
  game: `<rect x="5" y="5" width="22" height="22" rx="3"/><path d="M16 5v22M5 16h22"/>${dot(10.5, 10.5)}${dot(21.5, 21.5)}`,
  beyond: `<path d="M16 4l12.5 23h-25z"/><path d="M10.6 17h10.8M7.4 22.5h17.2" opacity="0.6"/>`,
  cplx: `<ellipse cx="16" cy="16" rx="13" ry="11"/><ellipse cx="12.5" cy="18" rx="7" ry="6"/>`,
  lower: `<path d="M5 5h6v6h6v6h6v5"/><path d="M3 27h26" stroke-width="3"/>`,
  quantum: `<circle cx="16" cy="16" r="12"/><ellipse cx="16" cy="16" rx="12" ry="4"/><path d="M16 16l7-9"/>${dot(23, 7)}`,
};
