// Every fish in the bay: where and when it feeds, which lure it takes, how it fights and how it looks.
// depth is metres below the surface, or 'bottom' for fish that keep to the bed.
export const SPECIES = [
  {
    id: 'reedPerch', name: 'Cá rô lau', spots: ['reeds', 'kelp'], depth: [0.5, 4],
    times: { dawn: 1, day: 1, dusk: 0.6, night: 0.1 }, lures: { worm: 1, spinner: 0.35, jig: 0.1 },
    kg: [0.15, 0.8], pricePerKg: 22, fight: { power: 0.35, stamina: 2.2, rest: [1.4, 2.4] },
    look: { len: 54, height: 0.36, back: '#56762a', side: '#b9b94a', belly: '#efe3a8', fin: '#d6602c', pattern: 'bars', tail: 'fork' },
  },
  {
    id: 'silverDace', name: 'Cá dát bạc', spots: ['reeds', 'kelp'], depth: [0.5, 4],
    times: { dawn: 1.2, day: 0.4, dusk: 1.2, night: 0.2 }, lures: { worm: 0.8, spinner: 0.8, jig: 0 },
    kg: [0.1, 0.45], pricePerKg: 30, fight: { power: 0.3, stamina: 1.6, rest: [0.9, 1.6] },
    look: { len: 48, height: 0.26, back: '#566a84', side: '#cfd8df', belly: '#f4f6f7', fin: '#9fb0bd', pattern: 'plain', tail: 'fork' },
  },
  {
    id: 'copperBream', name: 'Cá tráp đồng', spots: ['kelp', 'reeds'], depth: [2, 8],
    times: { dawn: 0.6, day: 1, dusk: 0.8, night: 0.3 }, lures: { worm: 1, spinner: 0.2, jig: 0.5 },
    kg: [0.6, 2.4], pricePerKg: 14, fight: { power: 0.5, stamina: 3, rest: [1.6, 2.6] },
    look: { len: 66, height: 0.5, back: '#6b4423', side: '#c47e3c', belly: '#ecc88e', fin: '#8a4a2a', pattern: 'scales', tail: 'fork' },
  },
  {
    id: 'stripeRunner', name: 'Cá sọc nhanh', spots: ['kelp', 'trench'], depth: [1, 7],
    times: { dawn: 0.8, day: 1.2, dusk: 0.6, night: 0 }, lures: { worm: 0.15, spinner: 1.3, jig: 0.2 },
    kg: [0.5, 1.8], pricePerKg: 26, fight: { power: 0.7, stamina: 3.2, rest: [0.8, 1.4] },
    look: { len: 72, height: 0.27, back: '#1f4f8a', side: '#8fc2dd', belly: '#eef6f8', fin: '#2b6f9e', pattern: 'waves', tail: 'fork' },
  },
  {
    id: 'kelpPike', name: 'Cá chó rong', spots: ['kelp'], depth: [1.5, 8.5],
    times: { dawn: 1.2, day: 0.5, dusk: 1.3, night: 0.3 }, lures: { worm: 0.2, spinner: 1.2, jig: 0.6 },
    kg: [1.2, 5], pricePerKg: 18, fight: { power: 0.85, stamina: 4.2, rest: [1.2, 2] },
    look: { len: 100, height: 0.2, back: '#2f5a2a', side: '#7fa44a', belly: '#e3e6b8', fin: '#a7632c', pattern: 'spots', tail: 'round', snout: true },
  },
  {
    id: 'mudwhisker', name: 'Cá trê bùn', spots: ['reeds', 'kelp', 'trench'], depth: 'bottom',
    times: { dawn: 0.5, day: 0.2, dusk: 1, night: 1.4 }, lures: { worm: 0.9, spinner: 0, jig: 1 },
    kg: [0.8, 4], pricePerKg: 12, fight: { power: 0.6, stamina: 4, rest: [1.8, 3] },
    look: { len: 82, height: 0.3, back: '#3d3a35', side: '#6e675b', belly: '#c9bea6', fin: '#4a453d', pattern: 'mottle', tail: 'round', whiskers: true },
  },
  {
    id: 'gloamEel', name: 'Lươn hoàng hôn', spots: ['trench', 'kelp'], depth: [6, 99],
    times: { dawn: 0.2, day: 0, dusk: 0.8, night: 1.5 }, lures: { worm: 0.3, spinner: 0, jig: 1.3 },
    kg: [0.7, 2.6], pricePerKg: 34, fight: { power: 0.65, stamina: 3.6, rest: [0.9, 1.5] },
    look: { len: 116, height: 0.1, back: '#1d2233', side: '#2e3550', belly: '#5d6782', fin: '#3a4466', pattern: 'glow', tail: 'eel' },
  },
  {
    id: 'moonSnapper', name: 'Cá hồng trăng', spots: ['trench'], depth: [8, 99],
    times: { dawn: 0.4, day: 0.3, dusk: 1, night: 1.3 }, lures: { worm: 0.4, spinner: 0.5, jig: 1.2 },
    kg: [1.5, 6], pricePerKg: 24, fight: { power: 0.8, stamina: 4.6, rest: [1.3, 2.2] },
    look: { len: 86, height: 0.42, back: '#9c2f3a', side: '#e0697a', belly: '#f7d2c8', fin: '#c0404f', pattern: 'plain', tail: 'fork' },
  },
  {
    id: 'brineSturgeon', name: 'Cá tầm cổ', spots: ['trench'], depth: [11, 99], rare: 0.18,
    times: { dawn: 0.5, day: 0.3, dusk: 0.9, night: 0.9 }, lures: { worm: 0.1, spinner: 0, jig: 0.7 },
    kg: [8, 22], pricePerKg: 16, fight: { power: 1.05, stamina: 9, rest: [1.6, 2.6] },
    look: { len: 160, height: 0.2, back: '#4a4f4e', side: '#7f8783', belly: '#cfd3c7', fin: '#5b6260', pattern: 'scutes', tail: 'shark', snout: true, whiskers: true },
  },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

// A one-line field note for the logbook: the spot, the time and the lure a species likes best.
export function fieldNote(sp) {
  const best = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1])[0][0];
  const spotNames = { reeds: 'Bãi lau nông', kelp: 'Vách rong', trench: 'Rãnh tối' };
  const lureNames = { worm: 'giun', spinner: 'mồi xoay', jig: 'mồi sáng' };
  return `${spotNames[sp.spots[0]]} · ${({ dawn: 'Bình minh', day: 'Ban ngày', dusk: 'Hoàng hôn', night: 'Ban đêm' })[best(sp.times)]} · ${lureNames[best(sp.lures)]}`;
}
