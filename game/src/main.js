// Emberfall Duel — game loop and combat.
// States: title -> intro -> fight -> over. Two humans share the
// keyboard, or player two is handed to a simple CPU phantom.

import { VIEW_W, FLOOR_Y, ARENA_LEFT, ARENA_RIGHT, GRAVITY, ROUND_SECONDS, MAX_HP, MOVES, FIGHTERS } from './config.js';
import { initInput, endFrame, axis, jumpHeld, guardHeld, attackPressed, wasPressed, anyPressed } from './input.js';
import { drawArena, drawFighter, drawSparks, drawHUD, drawTitle, drawControlsHint } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = Number(params.get('seed') || 1);
function rand() {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
}

let audio = null;
function blip(freq, dur, type = 'square', gain = 0.05) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + dur);
  } catch { /* sound is decoration; never break the game for it */ }
}

function makeFighter(i) {
  const def = FIGHTERS[i];
  return {
    i, def,
    x: def.startX, y: FLOOR_Y, vx: 0, vy: 0,
    dir: i === 0 ? 1 : -1,
    hp: MAX_HP, ghost: MAX_HP,
    state: 'idle', stateT: 0,
    move: null, moveKind: null, hasHit: false,
    phase: i * 2.1,
    wins: 0,
  };
}

const fighters = [makeFighter(0), makeFighter(1)];
let mode = 'title'; // title | intro | fight | over
let cpu = false;
let clock = ROUND_SECONDS;
let introT = 0;
let overT = 0;
let winner = null;
let message = '';
let sub = '';
let sparks = [];
let shake = 0;
let cpuThink = 0;

function resetRound() {
  for (const f of fighters) {
    const keep = f.wins;
    Object.assign(f, makeFighter(f.i));
    f.wins = keep;
  }
  clock = ROUND_SECONDS;
  sparks = [];
  mode = 'intro';
  introT = 0;
  winner = null;
}

function startAttack(f, kind) {
  f.state = 'attack';
  f.stateT = 0;
  f.move = MOVES[kind];
  f.moveKind = kind;
  f.hasHit = false;
  blip(kind === 'heavy' ? 140 : 220, 0.08, 'sawtooth', 0.03);
}

function burst(x, y, color, n, spread = 130) {
  for (let k = 0; k < n; k++) {
    sparks.push({
      x, y,
      vx: (rand() - 0.5) * spread * 2,
      vy: (rand() - 0.7) * spread,
      life: 0.4 + rand() * 0.3,
      maxLife: 0.7,
      color,
    });
  }
}

function resolveHit(att, vic) {
  const m = att.move;
  const guarded = vic.state === 'guard' && vic.y >= FLOOR_Y;
  const dmg = guarded ? m.chip : m.damage;
  vic.hp = Math.max(0, vic.hp - dmg);
  burst((att.x + vic.x) / 2, vic.y - 84, guarded ? '#9adcff' : att.def.accent, guarded ? 8 : 16);
  if (!guarded) {
    vic.state = 'hit';
    vic.stateT = 0;
    vic.vx = att.dir * m.knock;
    shake = att.moveKind === 'heavy' ? 7 : 3;
    blip(90, 0.12, 'square', 0.06);
  } else {
    vic.vx = att.dir * m.knock * 0.3;
    blip(300, 0.05, 'triangle', 0.03);
  }
  if (vic.hp <= 0) {
    vic.state = 'ko';
    vic.stateT = 0;
    winner = att;
    mode = 'over';
    overT = 0;
    burst(vic.x, vic.y - 60, '#ffffff', 30, 220);
  }
}

function updateFighter(f, foe, dt) {
  f.stateT += dt;
  if (f.ghost > f.hp) f.ghost = Math.max(f.hp, f.ghost - dt * 26);
  if (f.state === 'ko') return;

  const grounded = f.y >= FLOOR_Y;
  // Facing: always turn to the foe while on the ground and not attacking.
  if (grounded && f.state !== 'attack') f.dir = foe.x >= f.x ? 1 : -1;

  if (f.state === 'hit') {
    if (f.stateT >= (f.move ? 0.3 : 0.3)) { f.state = 'idle'; f.stateT = 0; }
  } else if (f.state === 'attack') {
    const m = f.move;
    const at = f.stateT;
    // The strike connects once, inside its active window, if the foe's
    // body is inside the move's range in the facing direction.
    if (!f.hasHit && at >= m.startup && at <= m.startup + m.active) {
      const dx = (foe.x - f.x) * f.dir;
      const dy = Math.abs((foe.y - 50) - (f.y - 50));
      if (dx > 6 && dx <= m.range + 26 && dy < 92 && foe.state !== 'ko') {
        f.hasHit = true;
        resolveHit(f, foe);
      }
    }
    if (at >= m.startup + m.active + m.recovery) {
      f.state = 'idle';
      f.stateT = 0;
      f.move = null;
      f.moveKind = null;
    }
  } else if (mode === 'fight') {
    const human = f.i === 0 || !cpu;
    let ax = 0;
    let jump = false;
    let guard = false;
    let atk = null;
    if (human) {
      ax = axis(f.i);
      jump = jumpHeld(f.i) && wasPressed(f.i === 0 ? 'KeyW' : 'ArrowUp');
      guard = guardHeld(f.i);
      if (attackPressed(f.i, 'light')) atk = 'light';
      if (attackPressed(f.i, 'heavy')) atk = 'heavy';
    } else {
      ({ ax, jump, guard, atk } = cpuDecide(f, foe, dt));
    }
    if (guard && grounded) {
      f.state = 'guard';
      f.vx = 0;
    } else {
      if (f.state === 'guard') f.state = 'idle';
      f.vx = ax * 235;
      f.state = ax !== 0 && grounded ? 'walk' : (grounded ? 'idle' : f.state);
      if (jump && grounded) {
        f.vy = -820;
        blip(500, 0.06, 'sine', 0.02);
      }
      if (atk) startAttack(f, atk);
    }
  }

  // Physics.
  f.vy += GRAVITY * dt;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.y >= FLOOR_Y) {
    f.y = FLOOR_Y;
    f.vy = 0;
  }
  f.vx *= grounded ? 0.72 : 0.94;
  f.x = Math.min(ARENA_RIGHT, Math.max(ARENA_LEFT, f.x));
  // Bodies cannot pass through each other.
  const minGap = 44;
  if (Math.abs(foe.x - f.x) < minGap && Math.abs(foe.y - f.y) < 80) {
    const push = (minGap - Math.abs(foe.x - f.x)) / 2 * Math.sign(f.x - foe.x || 1);
    f.x = Math.min(ARENA_RIGHT, Math.max(ARENA_LEFT, f.x + push));
  }
}

// A plain phantom: close in, strike inside range, sometimes guard a
// heavy wind-up, hop now and then. Deliberately beatable.
function cpuDecide(f, foe, dt) {
  cpuThink -= dt;
  const dx = foe.x - f.x;
  const dist = Math.abs(dx);
  const out = { ax: 0, jump: false, guard: false, atk: null };
  if (cpuThink <= 0) {
    cpuThink = 0.14 + rand() * 0.12;
    f.plan = rand();
  }
  const plan = f.plan ?? 0.5;
  if (foe.state === 'attack' && foe.moveKind === 'heavy' && dist < 130 && plan < 0.55) {
    out.guard = true;
    return out;
  }
  if (dist > MOVES.heavy.range + 18) {
    out.ax = Math.sign(dx);
    if (plan < 0.12) out.jump = true;
  } else if (dist > MOVES.light.range * 0.8) {
    out.ax = Math.sign(dx);
    if (plan < 0.4) out.atk = 'heavy';
  } else {
    if (plan < 0.62) out.atk = plan < 0.4 ? 'light' : 'heavy';
    else if (plan < 0.74) out.ax = -Math.sign(dx);
  }
  return out;
}

function setupShot(name) {
  mode = 'fight';
  const [a, b] = fighters;
  if (name === 'start') {
    mode = 'title';
    a.x = 262; b.x = 698;
    a.dir = 1; b.dir = -1;
  } else if (name === 'play') {
    a.x = 372; b.x = 472;
    a.hp = 72; a.ghost = 72;
    b.hp = 45; b.ghost = 58;
    clock = 63;
    startAttack(a, 'heavy');
    a.stateT = a.move.startup + 0.03; // inside the active frames
    b.state = 'hit';
    b.stateT = 0.05;
    burst(430, b.y - 84, a.def.accent, 22);
    burst(430, b.y - 84, '#ffffff', 8);
  } else if (name === 'end') {
    a.x = 420; b.x = 520;
    a.hp = 38; a.ghost = 38;
    b.hp = 0; b.ghost = 0; b.state = 'ko';
    winner = a;
    mode = 'over';
    clock = 41;
    message = 'KARA WINS';
    sub = 'ENTER — rematch';
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  const t = now / 1000;

  if (!shot) {
    if (mode === 'title') {
      if (wasPressed('Enter')) { cpu = false; fighters.forEach(f => f.wins = 0); resetRound(); }
      if (wasPressed('KeyC')) { cpu = true; fighters.forEach(f => f.wins = 0); resetRound(); }
    } else if (mode === 'intro') {
      introT += dt;
      message = introT < 1.0 ? 'ROUND 1' : 'FIGHT!';
      sub = introT < 1.0 ? `${fighters[0].def.name}  vs  ${fighters[1].def.name}` : '';
      if (introT >= 1.5) { mode = 'fight'; message = ''; sub = ''; }
    } else if (mode === 'fight') {
      clock -= dt;
      updateFighter(fighters[0], fighters[1], dt);
      updateFighter(fighters[1], fighters[0], dt);
      if (clock <= 0) {
        clock = 0;
        winner = fighters[0].hp === fighters[1].hp ? null : (fighters[0].hp > fighters[1].hp ? fighters[0] : fighters[1]);
        if (winner) { const loser = winner === fighters[0] ? fighters[1] : fighters[0]; loser.state = 'ko'; }
        mode = 'over';
        overT = 0;
      }
    } else if (mode === 'over') {
      overT += dt;
      updateFighter(fighters[0], fighters[1], dt);
      updateFighter(fighters[1], fighters[0], dt);
      message = winner ? `${winner.def.name} WINS` : 'DRAW';
      sub = 'ENTER — rematch';
      if (wasPressed('Enter') && overT > 0.6) {
        if (winner) winner.wins++;
        resetRound();
      }
    }
    if (wasPressed('KeyR') && mode !== 'title') resetRound();
  }

  // Sparks always tick (they are also the shot scenes' dressing).
  for (const s of sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 500 * dt;
    s.life -= dt;
  }
  sparks = sparks.filter(s => s.life > 0);
  shake = Math.max(0, shake - dt * 26);

  ctx.save();
  if (shake > 0) ctx.translate((rand() - 0.5) * shake, (rand() - 0.5) * shake);
  drawArena(ctx, t);
  // Far fighter first so the nearer one overlaps.
  drawFighter(ctx, fighters[1], t);
  drawFighter(ctx, fighters[0], t);
  drawSparks(ctx, sparks);
  ctx.restore();

  if (mode === 'title') {
    drawTitle(ctx, fighters, t);
  } else {
    drawHUD(ctx, fighters, clock, mode === 'intro' || mode === 'over' ? message : '', sub);
    drawControlsHint(ctx);
    if (fighters[0].wins + fighters[1].wins > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`rounds — KARA ${fighters[0].wins} · RHEN ${fighters[1].wins}`, VIEW_W / 2, 84);
    }
  }

  endFrame();
  requestAnimationFrame(frame);
}

initInput(window);
if (shot) {
  // Shot mode: the canvas fills the whole window so a screenshot of the
  // page is a screenshot of the game, nothing else.
  document.body.classList.add('shot');
  setupShot(shot);
}
requestAnimationFrame(frame);
// Screenshot harnesses wait for this flag.
window.__shotReady = true;
