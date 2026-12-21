// Sao Bấc's system. `kind` picks the planet's surface in the shader and its scenery on the ground.
// `ground` is the palette seen after landing: sky from top to horizon, three ridges, the soil and its lit edge.

export const STAR = { id: 'wick', name: 'Sao Bấc', radius: 190 };

export const WORLDS = [
  {
    id: 'cinderpan', name: 'Cinderpan', epithet: 'Hành tinh nóng bỏng', kind: 'lava',
    orbit: 440, radius: 62, period: 114, phase: 2.97, needs: 'veil',
    colors: ['#3a1d2b', '#7a2b2f', '#ff8a3c'], sky: { body: 'wick', x: 0.3, y: 0.3, size: 0.17 }, weather: 'ash',
    ground: { top: '#3b1230', low: '#f2703d', far: '#8f2f3d', mid: '#5d1f36', near: '#3a1530', soil: '#24102a', edge: '#ffb066' },
  },
  {
    id: 'marrow', name: 'Marrow', epithet: 'Cồn cát phủ người khổng lồ', kind: 'bone',
    orbit: 700, radius: 92, period: 163, phase: 3.99,
    colors: ['#b5623f', '#e0a45c', '#f7dfa6'], sky: { body: 'vell', x: 0.2, y: 0.25, size: 0.13 }, weather: 'dust',
    ground: { top: '#2c2a5c', low: '#f3b072', far: '#c97a5d', mid: '#a0525a', near: '#6f3852', soil: '#472643', edge: '#ffdc9a' },
  },
  {
    id: 'lanternhouse', name: 'Lanternhouse', epithet: 'Bến cảng còn sáng', kind: 'harbour',
    orbit: 900, radius: 34, period: 198, phase: 5.86, harbour: true, colors: ['#c98b4a', '#f1e3c2', '#ffd27a'],
  },
  {
    id: 'vell', name: 'Vell', epithet: 'Đại dương chín cơn bão', kind: 'ocean',
    orbit: 1120, radius: 118, period: 242, phase: 5.55,
    colors: ['#14506e', '#2f9c9b', '#f2ead0'], sky: { body: 'bellwether', x: 0.24, y: 0.27, size: 0.2 }, weather: 'rain',
    ground: { top: '#123a5c', low: '#9fd8c4', far: '#4f9aa0', mid: '#2c6c83', near: '#1c4a68', soil: '#12304d', edge: '#d8f5dd' },
  },
  {
    id: 'bellwether', name: 'Bellwether', epithet: 'Không thể hạ cánh', kind: 'gas',
    orbit: 1820, radius: 215, period: 374, phase: 5.26, gas: true,
    colors: ['#8d4a63', '#e08a6a', '#f8d9a0'],
  },
  {
    id: 'harrow', name: 'Harrow', epithet: 'Mặt trăng phủ bào tử', kind: 'moss',
    parent: 'bellwether', orbit: 490, radius: 64, period: 53, phase: 4.81,
    colors: ['#1f5149', '#58a06a', '#e7ef9d'], sky: { body: 'bellwether', x: 0.27, y: 0.3, size: 0.3 }, weather: 'spore',
    ground: { top: '#1a2150', low: '#7fc99a', far: '#3f8a7c', mid: '#285f66', near: '#1b4152', soil: '#12293c', edge: '#d9f59a' },
  },
  {
    id: 'tolly', name: 'Tolly', epithet: 'Băng ngân vang', kind: 'ice',
    parent: 'bellwether', orbit: 650, radius: 72, period: 81, phase: 4.96,
    colors: ['#6f9fd0', '#bfe3ee', '#ffffff'], sky: { body: 'bellwether', x: 0.23, y: 0.28, size: 0.26 }, weather: 'snow',
    ground: { top: '#1d2a6b', low: '#f0c6d6', far: '#9db4e0', mid: '#6d8fca', near: '#4a69a8', soil: '#2c4380', edge: '#ffffff' },
  },
  {
    id: 'sunder', name: 'Sunder', epithet: 'Vỡ nát nhưng vẫn ngân', kind: 'shard',
    orbit: 2850, radius: 110, period: 506, phase: 0.28,
    colors: ['#4b2f80', '#9a5fc4', '#ffc2e8'], sky: { body: 'hush', x: 0.24, y: 0.24, size: 0.1 }, weather: 'glass',
    ground: { top: '#1c1546', low: '#e58bb8', far: '#8d58ad', mid: '#5f3f93', near: '#422d74', soil: '#291d52', edge: '#ffd3f0' },
  },
  {
    id: 'hush', name: 'The Hush', epithet: 'Thế giới nuốt ánh sáng', kind: 'hush',
    orbit: 3450, radius: 98, period: 660, phase: 1.1, needs: 'lamp', hidden: true,
    colors: ['#10131f', '#26304a', '#8fe0d0'], sky: { body: 'wick', x: 0.2, y: 0.22, size: 0.03 }, weather: 'mote',
    ground: { top: '#060914', low: '#2b4a63', far: '#1d3148', mid: '#142338', near: '#0e182a', soil: '#080e1b', edge: '#8fe0d0' },
  },
  {
    id: 'keeper', name: 'Ninth Keeper', epithet: 'Tàu khảo sát lạnh giá', kind: 'wreck',
    orbit: 2420, radius: 30, period: 451, phase: 4.54, hidden: true, wreck: true,
    colors: ['#4c5a6e', '#93a3ad', '#f1e3c2'],
  },
];

export const worldById = Object.fromEntries(WORLDS.map((w) => [w.id, w]));
export const LANDABLE = WORLDS.filter((w) => w.ground);
