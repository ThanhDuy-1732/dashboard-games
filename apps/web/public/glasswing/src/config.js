// Every tuning number, rectangle, colour and answer for Glasswing Hour; the room is a fixed 1280x800 logical stage.
export const ROOM = {
  width: 1280, height: 800, hudHeight: 44, floorY: 650,
  hotspots: {
    urn: { x: 320, y: 506, w: 132, h: 212 }, lockbox: { x: 456, y: 424, w: 224, h: 144 }, tag: { x: 678, y: 286, w: 128, h: 86 },
    rose: { x: 952, y: 88, w: 168, h: 172 }, fanlight: { x: 486, y: 80, w: 308, h: 136 }, frames: { x: 32, y: 96, w: 276, h: 134 },
    cabinet: { x: 32, y: 238, w: 276, h: 414 }, gate: { x: 856, y: 250, w: 360, h: 460 },
  },
  cabinet: { x: 40, w: 260, y: 250, h: 402 },
  frames: [{ x: 40, y: 104, w: 78, h: 118, kind: 'leaf' }, { x: 131, y: 104, w: 78, h: 118, kind: 'bud' }, { x: 222, y: 104, w: 78, h: 118, kind: 'bloom' }],
  wheels: [{ x: 100, y: 474, r: 25, kind: 'leaf', label: 'LÁ' }, { x: 170, y: 474, r: 25, kind: 'bud', label: 'NỤ' }, { x: 240, y: 474, r: 25, kind: 'bloom', label: 'HOA' }],
  lockbox: { x: 464, y: 436, w: 204, h: 118 }, fanlight: { x: 640, y: 135, w: 290, h: 100 }, moon: { x: 644, y: 298, r: 90 }, rose: { x: 1036, y: 172, r: 76 },
  gate: { x: 1036, y: 458, w: 352, h: 452, ringX: 1036, ringY: 412, ringR: 88, handleX: 1036, handleY: 588, baseY: 704 },
  urn: { x: 384, rimY: 606, bloomX: 384, bloomY: 584, baseY: 720 }, bench: { x: 424, y: 538, w: 392, h: 168 }, tag: { x: 742, y: 336, w: 110, h: 64 },
  inventory: { slots: 6, x: 86, y: 716, w: 178, h: 78, gap: 10 }, journal: { y: 656, h: 47 },
  hudButtons: [{ id: 'hint', x: 1128, y: 5, w: 38, h: 34 }, { id: 'notes', x: 1174, y: 5, w: 38, h: 34 }, { id: 'mute', x: 1220, y: 5, w: 38, h: 34 }],
};
export const STEP = 1 / 60;
export const TIMING = { totalMs: 720000, stallMs: 45000, pourMs: 1200, bloomMs: 1800, doorOpenMs: 2200, hintCardSeconds: 9, toastSeconds: 3.6, keypadAutoCloseSeconds: 1.25, dialAutoCloseSeconds: 1.4 };
export const SOLUTION = { keypadCode: '362', seedDial: [4, 2, 7], seedDialAnswer: '427', moonGatePhase: 'full', moonGateFullIndex: 4 };
export const SCREEN = { title: 'title', room: 'room', win: 'win', lose: 'lose' };
export const PALETTE = {
  night: '#070d24', night2: '#0f2c44', glass: '#174b57', iron: '#0c151f', iron2: '#1b2733', sheen: '#2a7b7f', moon: '#f7f1d9',
  leaf0: '#0d352d', leaf1: '#1a644c', leaf2: '#3da36b', leaf3: '#92e6a6', crimson: '#b3344a', crimson2: '#74202f',
  br: '#c9963f', bh: '#f6d98a', bl: '#6e4a1c', amber: '#ffb85c', petal0: '#f6f2ff', petal1: '#d2bcff', petal2: '#9b7be0', heart: '#ffe27a', aura: '#b9a6ff',
  wing: '#d9f4ff', rim: '#1c2430', eye: '#e8a23c', panel: '#07131b', panel2: '#0c2230', cream: '#f4eedb', muted: '#9cb3b8', wrong: '#e0645a', ok: '#8fe3a3',
  wood: '#3a2517', wood2: '#6b4527', wood0: '#1f140c', parch: '#efe2c4', parch2: '#cdb98d', ink: '#2a2118', stone: '#64757d',
};
export const FONTS = { title: 'Georgia, "Times New Roman", serif', ui: '"Avenir Next", "Segoe UI", system-ui, -apple-system, sans-serif' };
export const SCREEN_TEXT = {
  title: 'Bí Ẩn Nhà Kính. Nhấn Enter hoặc chạm để bắt đầu.',
  roomStart: 'Nhà kính đã khóa. Giải ba ổ khóa trước khi trăng lặn.',
};
