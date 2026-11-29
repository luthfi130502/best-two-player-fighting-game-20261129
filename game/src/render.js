// All drawing for Emberfall Duel: the ember arena, the two duelists
// (built from shapes so the game needs no image files), hit sparks, and
// the HUD with both health bars and the round clock.

import { VIEW_W, VIEW_H, FLOOR_Y, MAX_HP } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawArena(ctx, t) {
  // Dusk sky over the ember chasm.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.55, '#4a1e3f');
  sky.addColorStop(0.8, '#8c3a2b');
  sky.addColorStop(1, '#2a0f0a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Far pillars of the ruined court.
  ctx.fillStyle = 'rgba(20,10,28,0.85)';
  for (const [x, w, h] of [[40, 54, 300], [150, 38, 230], [790, 44, 270], [884, 60, 320]]) {
    ctx.fillRect(x, FLOOR_Y - h, w, h);
    ctx.fillRect(x - 6, FLOOR_Y - h - 12, w + 12, 14);
  }

  // Drifting embers.
  ctx.fillStyle = 'rgba(255,166,66,0.8)';
  for (let i = 0; i < 26; i++) {
    const ex = (i * 173 + ((t * (14 + (i % 5) * 6)) % 240)) % VIEW_W;
    const ey = VIEW_H - ((i * 97 + t * (22 + (i % 4) * 9)) % 330) - 30;
    ctx.globalAlpha = 0.25 + 0.55 * ((i * 7) % 10) / 10;
    ctx.fillRect(ex, ey, 3, 3);
  }
  ctx.globalAlpha = 1;

  // The duelling platform: stone slab with a glowing seam.
  ctx.fillStyle = '#241722';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.fillStyle = '#3d2733';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, 10);
  ctx.fillStyle = 'rgba(255,120,40,0.55)';
  ctx.fillRect(0, FLOOR_Y + 10, VIEW_W, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (let x = 30; x < VIEW_W; x += 92) ctx.fillRect(x, FLOOR_Y + 34, 52, 5);
}

// One duelist. `f` carries x, y (feet), dir (+1 faces right), state,
// stateT (seconds in state), move (the attack in flight), hp and the
// palette from config. Attack arcs are drawn at the move's true range.
export function drawFighter(ctx, f, t) {
  const bob = f.state === 'idle' ? Math.sin(t * 3 + f.phase) * 2 : 0;
  const x = f.x;
  const feet = f.y + bob * (f.y >= FLOOR_Y ? 1 : 0);
  const crouch = f.state === 'guard' || f.state === 'crouch' ? 12 : 0;
  const hipY = feet - 52 + crouch;
  const shoulderY = feet - 96 + crouch;
  const headY = shoulderY - 17;
  const d = f.dir;

  ctx.save();
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(x, FLOOR_Y + 8, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const ko = f.state === 'ko';
  if (ko) {
    // Fallen: body flat on the stone.
    ctx.translate(x, feet - 8);
    ctx.rotate(d * 0.06);
    ctx.fillStyle = f.def.giDark;
    roundRect(ctx, -46, -13, 92, 20, 9);
    ctx.fill();
    ctx.fillStyle = f.def.gi;
    roundRect(ctx, -30, -16, 52, 16, 8);
    ctx.fill();
    ctx.fillStyle = f.def.skin;
    ctx.beginPath();
    ctx.arc(52 * d, -8, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = f.def.hair;
    ctx.beginPath();
    ctx.arc(52 * d, -11, 12, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Legs: simple two-segment stance, scissoring while walking.
  const stride = f.state === 'walk' ? Math.sin(t * 11 + f.phase) * 13 : 0;
  ctx.strokeStyle = f.def.giDark;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, hipY);
  ctx.lineTo(x - 13 * d + stride, feet - 2);
  ctx.moveTo(x, hipY);
  ctx.lineTo(x + 15 * d - stride, feet - 2);
  ctx.stroke();

  // Torso.
  ctx.fillStyle = f.def.gi;
  roundRect(ctx, x - 17, shoulderY, 34, 48 - crouch * 0.4, 10);
  ctx.fill();
  ctx.fillStyle = f.def.belt;
  ctx.fillRect(x - 17, hipY - 8, 34, 7);

  // Head and headband with trailing tails.
  ctx.fillStyle = f.def.skin;
  ctx.beginPath();
  ctx.arc(x + 3 * d, headY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = f.def.hair;
  ctx.beginPath();
  ctx.arc(x + 3 * d, headY - 3, 13, Math.PI * 1.02, Math.PI * 1.98);
  ctx.fill();
  ctx.strokeStyle = f.def.accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 8 * d, headY - 8);
  ctx.quadraticCurveTo(x - 24 * d, headY - 2 + Math.sin(t * 5 + f.phase) * 3, x - 30 * d, headY + 9);
  ctx.stroke();

  // Arms and weapon. The striking arm extends through the attack's
  // startup and holds at full reach through the active frames.
  const armY = shoulderY + 13;
  let reach = 16;
  let blade = 20;
  if (f.state === 'attack' && f.move) {
    const m = f.move;
    const total = m.startup + m.active + m.recovery;
    const at = f.stateT;
    const k = at < m.startup ? at / m.startup : at < m.startup + m.active ? 1 : Math.max(0, 1 - (at - m.startup - m.active) / m.recovery);
    reach = 16 + (m.range - 14) * k;
    blade = f.moveKind === 'heavy' ? 30 : 22;
    // The range arc: a translucent fan showing exactly how far the
    // strike reaches, so range is readable at a glance.
    ctx.fillStyle = f.def.accent + '40';
    ctx.beginPath();
    ctx.moveTo(x, armY);
    ctx.arc(x, armY, m.range + blade * 0.55, d > 0 ? -0.5 : Math.PI - 0.5, d > 0 ? 0.42 : Math.PI + 0.5, d < 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = f.def.accent;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = f.def.skin;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x + 4 * d, armY);
  ctx.lineTo(x + reach * d, armY + (f.state === 'attack' ? 0 : 6));
  ctx.stroke();
  // Guard arm.
  ctx.beginPath();
  ctx.moveTo(x - 2 * d, armY + 4);
  ctx.lineTo(x + (f.state === 'guard' ? 20 : 10) * d, armY + (f.state === 'guard' ? -2 : 12));
  ctx.stroke();
  // Blade at the striking hand.
  if (f.state !== 'guard') {
    ctx.strokeStyle = '#e9f2ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    const hx = x + reach * d;
    ctx.moveTo(hx, armY + (f.state === 'attack' ? 0 : 6));
    ctx.lineTo(hx + blade * d, armY - 6 + (f.state === 'attack' ? 0 : 8));
    ctx.stroke();
  }
  if (f.state === 'guard') {
    // Guard shimmer in front of the body.
    ctx.strokeStyle = f.def.accent;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x + 26 * d, shoulderY + 26, 27, -1.1, 1.1);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
}

export function drawHUD(ctx, fighters, clock, message, sub) {
  // Health bars: name, draining bar with a pale ghost of recent damage.
  fighters.forEach((f, i) => {
    const w = 372;
    const x = i === 0 ? 36 : VIEW_W - 36 - w;
    const y = 26;
    ctx.fillStyle = 'rgba(8,6,14,0.72)';
    roundRect(ctx, x - 8, y - 8, w + 16, 52, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = i === 0 ? 'left' : 'right';
    ctx.fillText(f.def.name, i === 0 ? x : x + w, y + 8);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText(f.def.title, i === 0 ? x : x + w, y + 24);
    const bw = w;
    const bh = 13;
    const by = y + 30;
    ctx.fillStyle = '#12060a';
    roundRect(ctx, x, by, bw, bh, 5);
    ctx.fill();
    const ghost = Math.max(f.hp, f.ghost) / MAX_HP;
    const hp = f.hp / MAX_HP;
    ctx.fillStyle = '#f5e9c9';
    if (i === 0) roundRect(ctx, x, by, bw * ghost, bh, 5); else roundRect(ctx, x + bw * (1 - ghost), by, bw * ghost, bh, 5);
    ctx.fill();
    ctx.fillStyle = f.hp > 30 ? '#57d95e' : '#e8452c';
    if (i === 0) roundRect(ctx, x, by, bw * hp, bh, 5); else roundRect(ctx, x + bw * (1 - hp), by, bw * hp, bh, 5);
    ctx.fill();
  });

  // Round clock.
  ctx.fillStyle = 'rgba(8,6,14,0.72)';
  roundRect(ctx, VIEW_W / 2 - 33, 18, 66, 44, 9);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(clock))), VIEW_W / 2, 53);

  if (message) {
    ctx.fillStyle = 'rgba(8,6,14,0.66)';
    roundRect(ctx, VIEW_W / 2 - 300, 196, 600, 92, 14);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(message, VIEW_W / 2, 248);
    if (sub) {
      ctx.fillStyle = '#fff';
      ctx.font = '17px system-ui, sans-serif';
      ctx.fillText(sub, VIEW_W / 2, 276);
    }
  }
}

export function drawTitle(ctx, fighters, t) {
  ctx.fillStyle = 'rgba(10,5,18,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('EMBERFALL DUEL', VIEW_W / 2, 118);
  ctx.fillStyle = '#f5e9c9';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Two duelists. One stone. The court is watching.', VIEW_W / 2, 152);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('ENTER — two players, one keyboard', VIEW_W / 2, 402);
  ctx.fillText('C — duel the tide phantom (CPU)', VIEW_W / 2, 428);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('KARA: A/D move · W jump · S guard · F light · G heavy        RHEN: ←/→ move · ↑ jump · ↓ guard · K light · L heavy', VIEW_W / 2, 470);
  ctx.fillText('Guarded hits chip for almost nothing. Heavy strikes reach farther and hit harder — and leave you open.', VIEW_W / 2, 494);
}

export function drawControlsHint(ctx) {
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('A/D + F/G — KARA      ·      ←/→ + K/L — RHEN      ·      S / ↓ guard      ·      R rematch', VIEW_W / 2, VIEW_H - 12);
}
