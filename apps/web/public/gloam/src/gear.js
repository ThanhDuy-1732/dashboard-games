// The tackle: rods set how far a cast reaches, lines how much strain they hold, lures where they fish.
export const RODS = [
  { id: 'willow', name: 'Cần liễu', reach: 300, len: 96, blurb: 'Ném gần, dễ dùng', price: 0 },
  { id: 'ash', name: 'Cần gỗ tần bì', reach: 460, len: 108, blurb: 'Vươn qua mép rong', price: 70 },
  { id: 'gloam', name: 'Cần carbon', reach: 640, len: 120, blurb: 'Ném sâu tới rãnh tối', price: 190 },
];

export const LINES = [
  { id: 'twine', name: 'Dây sợi', strength: 1, blurb: 'Dễ đứt khi cá vùng mạnh', price: 0 },
  { id: 'braid', name: 'Dây bện', strength: 1.4, blurb: 'Chịu căng hơn 40%', price: 90 },
  { id: 'wire', name: 'Dây thép', strength: 1.85, blurb: 'Đủ khỏe để câu cá tầm', price: 220 },
];

export const LURES = [
  { id: 'worm', name: 'Giun đỏ', key: 'Digit1', rig: 'float', depthPx: 62, blurb: 'Treo dưới phao', price: 0, color: '#d24a5e' },
  { id: 'spinner', name: 'Mồi xoay', key: 'Digit2', rig: 'mid', depthPx: 128, blurb: 'Giữa tầng nước, kéo để lóe sáng', price: 45, color: '#e6b84a' },
  { id: 'jig', name: 'Mồi sáng', key: 'Digit3', rig: 'bottom', depthPx: 0, blurb: 'Chìm xuống đáy, sáng ban đêm', price: 95, color: '#7ff0d0' },
];

export const rodOf = (state) => RODS.find((g) => g.id === state.gear.rod);
export const lineOf = (state) => LINES.find((g) => g.id === state.gear.line);
export const lureOf = (state) => LURES.find((g) => g.id === state.gear.lure);

// Equips a bought rod or line the moment it is bought; lures are switched with 1-3.
export function equip(state, item) {
  if (RODS.includes(item)) state.gear.rod = item.id;
  else if (LINES.includes(item)) state.gear.line = item.id;
  else state.gear.lure = item.id;
}
