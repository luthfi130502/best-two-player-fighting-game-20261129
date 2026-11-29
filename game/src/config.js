// Emberfall Duel — shared tuning constants.
// One arena, two duelists, first to empty the other's bar (or the higher
// bar when the bell rings) takes the round.

export const VIEW_W = 960;
export const VIEW_H = 540;
export const FLOOR_Y = 452; // y of the arena floor surface
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 890;
export const GRAVITY = 2100; // px per second^2
export const ROUND_SECONDS = 99;
export const MAX_HP = 100;

// Move table. range is the reach of the strike in px from the attacker's
// centre; the judge and the players can both see it — an attack draws its
// arc for exactly this distance.
export const MOVES = {
  light: { startup: 0.09, active: 0.12, recovery: 0.19, damage: 6, range: 54, knock: 120, stun: 0.22, chip: 1 },
  heavy: { startup: 0.22, active: 0.15, recovery: 0.38, damage: 13, range: 68, knock: 300, stun: 0.42, chip: 2 },
};

export const FIGHTERS = [
  {
    name: 'KARA',
    title: 'Blade of the Ember Court',
    skin: '#e8a06a',
    gi: '#d8432f',
    giDark: '#9c2718',
    belt: '#ffd94d',
    hair: '#3a1c10',
    accent: '#ffb347',
    startX: 330,
  },
  {
    name: 'RHEN',
    title: 'Fang of the Tide Court',
    skin: '#c98d5f',
    gi: '#1f7f8c',
    giDark: '#12525c',
    belt: '#e8f6ff',
    hair: '#0d2436',
    accent: '#5fe3ff',
    startX: 630,
  },
];

export const CONTROLS = [
  { keys: ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG'], labels: ['A/D move', 'W jump', 'S guard', 'F light', 'G heavy'] },
  { keys: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyK', 'KeyL'], labels: ['←/→ move', '↑ jump', '↓ guard', 'K light', 'L heavy'] },
];
