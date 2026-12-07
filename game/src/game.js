// KAMPUNG CUP — 8 Teams, 6 Stadiums, 18 Power-Ups: 5v5 Street Soccer.
// A village street-soccer game: dirt pitch at dusk, string lights, a becak parked
// by the touchline, warung stalls, and chickens that wander onto the pitch.
// Original code, plain canvas 2D, no assets, no network. Keyboard + mouse.
//
// Controls: WASD / arrows = move, hold SPACE = charge shot (release to shoot),
// K = pass, SHIFT = sprint (drains stamina), P = pause, R = restart, M = menu.
// Menu: click a team card (or keys 1-8), click stadium arrows (or [ ]), ENTER = kick off.

const W = 1280, H = 720;
const PITCH = { x: 70, y: 110, w: 1140, h: 500 };
const GOAL_HALF = 62;                 // goal mouth half-height
const MATCH_SECONDS = 120;             // 2-minute match, golden goal on a draw
const STEP = 1 / 60;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

// ---------------------------------------------------------------- data ---
const TEAMS = [
  { name: 'Garuda Kampung', short: 'GRD', c1: '#d42a2a', c2: '#ffffff', speed: 1.0, power: 1.0,
    story: 'Anak kampung yang latihan tiap sore di lapangan sawah.' },
  { name: 'Becak United', short: 'BCK', c1: '#f2a900', c2: '#222222', speed: 0.95, power: 1.1,
    story: 'Tukang becak yang larinya kencang karena ngejar setoran.' },
  { name: 'Warung FC', short: 'WRG', c1: '#1f7a3d', c2: '#ffe08a', speed: 1.05, power: 0.95,
    story: 'Dibayarin kopi sama pemilik warung tiap kali menang.' },
  { name: 'Sawah Rovers', short: 'SWH', c1: '#2e86c1', c2: '#eaf6ff', speed: 1.0, power: 1.05,
    story: 'Kuat lumpur sawah: tidak pernah capek, tidak pernah mundur.' },
  { name: 'Pasar Strikers', short: 'PSR', c1: '#8e44ad', c2: '#ffd6ff', speed: 1.1, power: 0.9,
    story: 'Paling cepat karena terbiasa rebutan lapak jam 4 pagi.' },
  { name: 'Ojek Boys', short: 'OJK', c1: '#e67e22', c2: '#1a1a1a', speed: 1.08, power: 0.95,
    story: 'Ngebut di jalan, ngebut juga di lapangan.' },
  { name: 'Nelayan FC', short: 'NLY', c1: '#16a085', c2: '#ffffff', speed: 0.92, power: 1.15,
    story: 'Tendangannya sekuat ombak: sekali kena, kiper mental.' },
  { name: 'Gunung Stars', short: 'GNG', c1: '#5d4037', c2: '#ffcc80', speed: 1.02, power: 1.02,
    story: 'Turun gunung cuma untuk satu hal: bawa pulang piala.' },
];
const STADIUMS = [
  { name: 'Lapangan Sawah', pitch: '#5d8a3c', line: '#e8f5d8', sky: '#2b4a6f', deco: 'sawah' },
  { name: 'Pantai Pasir', pitch: '#c9a86a', line: '#fff6dd', sky: '#e8863a', deco: 'pantai' },
  { name: 'Gang Sempit', pitch: '#6e7f80', line: '#ffe9a8', sky: '#3a2f4a', deco: 'gang' },
  { name: 'Alun-Alun Kota', pitch: '#4e7d4a', line: '#ffffff', sky: '#1d3a5f', deco: 'alun' },
  { name: 'Atap Warung', pitch: '#7a5a3a', line: '#ffd76a', sky: '#7a2e4d', deco: 'atap' },
  { name: 'Lapangan Sekolah', pitch: '#3f8f5f', line: '#fff200', sky: '#274b8f', deco: 'sekolah' },
];
// 18 power-ups: id, name, colour, seconds, what it does (applied in code by id).
const POWERUPS = [
  { id: 'kilat', name: 'Sepatu Kilat', c: '#ffe600', dur: 8, desc: '+60% lari' },
  { id: 'meriam', name: 'Tendangan Meriam', c: '#ff5722', dur: 8, desc: 'tembakan 2x kuat' },
  { id: 'es', name: 'Tembok Es', c: '#7dd3fc', dur: 3, desc: 'bekukan lawan 3 dtk' },
  { id: 'api', name: 'Bola Api', c: '#ef4444', dur: 10, desc: 'bola membara, susah ditahan' },
  { id: 'magnet', name: 'Magnet Bola', c: '#c084fc', dur: 8, desc: 'bola nempel ke kamu' },
  { id: 'kopi', name: 'Kopi Tubruk', c: '#92400e', dur: 0, desc: 'stamina penuh instan' },
  { id: 'pisang', name: 'Tendangan Pisang', c: '#facc15', dur: 8, desc: 'tembakan melengkung' },
  { id: 'ganda', name: 'Gol Ganda', c: '#f472b6', dur: 10, desc: 'gol berikutnya dihitung 2' },
  { id: 'ayam', name: 'Ayam Liar', c: '#f97316', dur: 0, desc: '3 ayam kacau masuk lapangan' },
  { id: 'perisai', name: 'Perisai Bambu', c: '#22c55e', dur: 10, desc: 'bola tidak bisa direbut' },
  { id: 'peluit', name: 'Peluit Wasit', c: '#e5e7eb', dur: 2, desc: 'semua pemain berhenti' },
  { id: 'emas', name: 'Bola Emas', c: '#ffd700', dur: 0, desc: 'langsung +1 gol!' },
  { id: 'roda', name: 'Sepatu Roda', c: '#38bdf8', dur: 8, desc: 'lari super tapi licin' },
  { id: 'raksasa', name: 'Gawang Raksasa', c: '#a78bfa', dur: 10, desc: 'gawang lawan membesar' },
  { id: 'kerupuk', name: 'Kerupuk Renyah', c: '#fda4af', dur: 0, desc: 'tendangan kecil +cepat' },
  { id: 'bendera', name: 'Bendera Suporter', c: '#34d399', dur: 8, desc: 'satu tim ikut ngebut' },
  { id: 'lambat', name: 'Lumpur Sawah', c: '#78350f', dur: 6, desc: 'lawan melambat 6 dtk' },
  { id: 'emas2', name: 'Sepatu Emas', c: '#fbbf24', dur: 12, desc: 'semua efek kecil aktif' },
];
const FORMATION = [ // 5v5 home spots, relative to own half (x from own goal)
  { x: 0.06, y: 0.50, role: 'GK' },
  { x: 0.26, y: 0.22, role: 'DF' },
  { x: 0.26, y: 0.78, role: 'DF' },
  { x: 0.48, y: 0.38, role: 'MF' },
  { x: 0.48, y: 0.62, role: 'FW' },
];

// ---------------------------------------------------------------- state --
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || '';
const SEED = parseInt(params.get('seed') || '7', 10);
const rng = mulberry32(SEED);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
let scale = 1, offX = 0, offY = 0;
function fit() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(innerWidth * dpr); canvas.height = Math.floor(innerHeight * dpr);
  scale = Math.min(canvas.width / W, canvas.height / H);
  offX = (canvas.width - W * scale) / 2; offY = (canvas.height - H * scale) / 2;
}
addEventListener('resize', fit); fit();

const S = {
  screen: 'menu',            // menu | play | end
  teamIdx: 0, stadiumIdx: 0, oppIdx: 3,
  clock: MATCH_SECONDS, elapsed: 0, golden: false,
  score: [0, 0], shots: [0, 0], touches: [0, 0],
  goalTimer: 0, goalMsg: '', kickoffTimer: 0,
  charge: 0, paused: false, whistle: 0,
  players: [], ball: { x: 0, y: 0, vx: 0, vy: 0, r: 9, fire: 0, curve: 0 },
  pickups: [], pickupTimer: 8, chickens: [], chickenTimer: 14,
  confetti: [], crowd: [], msg: '', msgTimer: 0,
  teamFx: [{}, {}],          // team-wide effect timers, by team index
  result: '', winner: -1,
};
for (let i = 0; i < 220; i++) {
  S.crowd.push({ x: rng(), y: rng(), c: ['#ff5b5b', '#ffd23f', '#4fc3f7', '#9dff57', '#ff9ff3'][i % 5], ph: rng() * 6 });
}

const keys = {};
let audio = null;
function beep(freq, dur, type, vol) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type || 'square'; o.frequency.value = freq;
    g.gain.value = vol || 0.05; g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch (e) { /* silent without audio */ }
}
function sfx(name) {
  if (name === 'kick') beep(180, 0.08, 'square', 0.06);
  else if (name === 'goal') { beep(523, 0.12, 'triangle', 0.08); setTimeout(() => beep(659, 0.12, 'triangle', 0.08), 110); setTimeout(() => beep(784, 0.25, 'triangle', 0.09), 220); }
  else if (name === 'whistle') { beep(2100, 0.18, 'sine', 0.07); setTimeout(() => beep(2100, 0.3, 'sine', 0.07), 200); }
  else if (name === 'pickup') beep(880, 0.1, 'sine', 0.06);
}

// ------------------------------------------------------------- world -----
function makePlayers() {
  const list = [];
  for (let t = 0; t < 2; t++) {
    const team = t === 0 ? TEAMS[S.teamIdx] : TEAMS[S.oppIdx];
    for (let i = 0; i < 5; i++) {
      const f = FORMATION[i];
      const hx = t === 0 ? PITCH.x + f.x * PITCH.w : PITCH.x + (1 - f.x) * PITCH.w;
      list.push({ team: t, idx: i, role: f.role, hx, hy: PITCH.y + f.y * PITCH.h,
        x: hx, y: PITCH.y + f.y * PITCH.h, vx: 0, vy: 0, r: 16,
        speed: 205 * team.speed, stamina: 100, frozen: 0, fx: {}, isUser: t === 0 && i === 4 });
    }
  }
  return list;
}
function resetPositions(kickoffTeam) {
  for (const p of S.players) { p.x = p.hx; p.y = p.hy; p.vx = 0; p.vy = 0; p.frozen = 0; }
  S.ball.x = PITCH.x + PITCH.w / 2; S.ball.y = PITCH.y + PITCH.h / 2;
  S.ball.vx = 0; S.ball.vy = 0; S.ball.fire = 0; S.ball.curve = 0;
  S.kickoffTimer = 1.0;
  const taker = S.players.find((p) => p.team === kickoffTeam && p.role === 'FW');
  if (taker) { taker.x = S.ball.x - (kickoffTeam === 0 ? 26 : -26); taker.y = S.ball.y; }
}
function startMatch() {
  S.players = makePlayers();
  S.score = [0, 0]; S.shots = [0, 0]; S.touches = [0, 0];
  S.clock = MATCH_SECONDS; S.elapsed = 0; S.golden = false;
  S.pickups = []; S.pickupTimer = 8; S.chickens = []; S.chickenTimer = 14;
  S.confetti = []; S.teamFx = [{}, {}]; S.goalTimer = 0; S.msg = ''; S.result = ''; S.winner = -1;
  resetPositions(0);
  S.screen = 'play'; S.paused = false;
  sfx('whistle');
  statusEl.textContent = 'Pertandingan dimulai.';
}
function endMatch() {
  S.screen = 'end';
  if (S.score[0] > S.score[1]) { S.winner = 0; S.result = 'MENANG! Piala Kampung dibawa pulang!'; }
  else if (S.score[1] > S.score[0]) { S.winner = 1; S.result = 'Kalah tipis. Latihan lagi besok sore!'; }
  else { S.winner = -1; S.result = 'Seri! Pertandingan berakhir imbang.'; }
  sfx('whistle');
}
function doGoal(team) {
  const mult = S.teamFx[team].ganda ? 2 : 1;
  S.score[team] += mult;
  S.goalMsg = mult === 2 ? 'GOOOL! (GOL GANDA x2)' : 'GOOOL!';
  S.goalTimer = 2.5;
  S.teamFx[team].ganda = 0;
  for (let i = 0; i < 90; i++) {
    S.confetti.push({ x: PITCH.x + PITCH.w / 2 + (rng() - 0.5) * 300, y: PITCH.y + 60 + rng() * 80,
      vx: (rng() - 0.5) * 260, vy: -rng() * 260 - 40, c: ['#ffd23f', '#ff5b5b', '#4fc3f7', '#9dff57'][i % 4], life: 1.6 });
  }
  sfx('goal');
  statusEl.textContent = S.goalMsg + ' Skor ' + S.score[0] + ' - ' + S.score[1];
  if (S.golden) { endMatch(); return; }
  resetPositions(1 - team);
}
function applyPowerup(p, def) {
  const t = S.elapsed;
  const fx = p.fx, tf = S.teamFx[p.team];
  if (def.id === 'kilat') fx.speedUntil = t + def.dur;
  else if (def.id === 'meriam') fx.powerUntil = t + def.dur;
  else if (def.id === 'es') for (const q of S.players) if (q.team !== p.team) q.frozen = 3;
  else if (def.id === 'api') S.ball.fire = def.dur;
  else if (def.id === 'magnet') fx.magnetUntil = t + def.dur;
  else if (def.id === 'kopi') p.stamina = 100;
  else if (def.id === 'pisang') fx.curveUntil = t + def.dur;
  else if (def.id === 'ganda') tf.ganda = t + def.dur;
  else if (def.id === 'ayam') for (let i = 0; i < 3; i++) spawnChicken();
  else if (def.id === 'perisai') fx.shieldUntil = t + def.dur;
  else if (def.id === 'peluit') S.whistle = def.dur;
  else if (def.id === 'emas') { S.score[p.team] += 1; S.msg = 'BOLA EMAS! +1 gol langsung!'; S.msgTimer = 2; if (S.golden) { endMatch(); return; } }
  else if (def.id === 'roda') fx.rodaUntil = t + def.dur;
  else if (def.id === 'raksasa') tf.bigGoalUntil = t + def.dur;
  else if (def.id === 'kerupuk') { fx.speedUntil = t + 4; p.stamina = Math.min(100, p.stamina + 40); }
  else if (def.id === 'bendera') tf.teamSpeedUntil = t + def.dur;
  else if (def.id === 'lambat') for (const q of S.players) if (q.team !== p.team) q.frozen = Math.max(q.frozen, 0);
  else if (def.id === 'emas2') { fx.speedUntil = t + 12; fx.powerUntil = t + 12; p.stamina = 100; }
  if (def.id === 'lambat') for (const q of S.players) if (q.team !== p.team) q.slowUntil = t + def.dur;
  if (def.id !== 'emas') { S.msg = p.team === 0 ? 'Kamu dapat: ' + def.name + ' — ' + def.desc : 'Lawan dapat: ' + def.name; S.msgTimer = 2.5; }
  sfx('pickup');
}
function spawnChicken() {
  S.chickens.push({ x: rng() < 0.5 ? PITCH.x - 20 : PITCH.x + PITCH.w + 20,
    y: PITCH.y + 40 + rng() * (PITCH.h - 80), vx: (rng() < 0.5 ? 1 : -1) * (50 + rng() * 60), vy: 0, flap: rng() * 6 });
}
function spawnPickup() {
  const def = POWERUPS[Math.floor(rng() * POWERUPS.length)];
  S.pickups.push({ def, x: PITCH.x + 80 + rng() * (PITCH.w - 160), y: PITCH.y + 60 + rng() * (PITCH.h - 120), born: S.elapsed });
}

// -------------------------------------------------------------- input ----
addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = true;
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase())) e.preventDefault();
  if (S.screen === 'menu') {
    if (e.key >= '1' && e.key <= '8') S.teamIdx = parseInt(e.key, 10) - 1;
    if (e.key === '[') S.stadiumIdx = (S.stadiumIdx + STADIUMS.length - 1) % STADIUMS.length;
    if (e.key === ']') S.stadiumIdx = (S.stadiumIdx + 1) % STADIUMS.length;
    if (e.key === 'Enter') startMatch();
  } else if (S.screen === 'play') {
    if (e.key.toLowerCase() === 'p') S.paused = !S.paused;
    if (e.key.toLowerCase() === 'r') startMatch();
    if (e.key.toLowerCase() === 'm') S.screen = 'menu';
  } else if (S.screen === 'end') {
    if (e.key.toLowerCase() === 'r') startMatch();
    if (e.key.toLowerCase() === 'm') S.screen = 'menu';
  }
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('mousedown', (e) => {
  const r = canvas.getBoundingClientRect();
  const mx = ((e.clientX - r.left) / r.width) * W, my = ((e.clientY - r.top) / r.height) * H;
  if (S.screen === 'menu') {
    for (let i = 0; i < 8; i++) {
      const bx = 90 + (i % 4) * 280, by = 250 + Math.floor(i / 4) * 110;
      if (mx >= bx && mx <= bx + 260 && my >= by && my <= by + 92) { S.teamIdx = i; beep(600, 0.06, 'sine', 0.05); return; }
    }
    if (mx >= 430 && mx <= 470 && my >= 505 && my <= 545) { S.stadiumIdx = (S.stadiumIdx + STADIUMS.length - 1) % STADIUMS.length; return; }
    if (mx >= 810 && mx <= 850 && my >= 505 && my <= 545) { S.stadiumIdx = (S.stadiumIdx + 1) % STADIUMS.length; return; }
    if (mx >= 490 && mx <= 790 && my >= 575 && my <= 640) startMatch();
  } else if (S.screen === 'end') {
    if (mx >= 440 && mx <= 640 && my >= 560 && my <= 615) startMatch();
    if (mx >= 660 && mx <= 840 && my >= 560 && my <= 615) S.screen = 'menu';
  }
});

// ----------------------------------------------------------- autopilot ---
// Steers the user captain for screenshot scenes (and for the ?shot= sim).
function autopilotInput(p) {
  const b = S.ball, goalX = PITCH.x + PITCH.w, goalY = PITCH.y + PITCH.h / 2;
  const d = dist(p.x, p.y, b.x, b.y);
  let dx = 0, dy = 0;
  if (d < 26) { dx = goalX - p.x; dy = goalY - p.y; }
  else { dx = b.x - p.x; dy = b.y - p.y; }
  const m = Math.hypot(dx, dy) || 1;
  return { x: dx / m, y: dy / m, shoot: d < 30 && Math.abs(p.x - goalX) < 300, pass: false, sprint: d > 120 };
}

// ---------------------------------------------------------------- step ---
function step(dt) {
  if (S.screen !== 'play' || S.paused) return;
  if (S.whistle > 0) { S.whistle -= dt; return; }
  if (S.goalTimer > 0) {
    S.goalTimer -= dt;
    for (const c of S.confetti) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 500 * dt; c.life -= dt; }
    S.confetti = S.confetti.filter((c) => c.life > 0);
    if (S.goalTimer <= 0 && S.screen === 'play') S.kickoffTimer = 0.4;
    return;
  }
  if (S.kickoffTimer > 0) { S.kickoffTimer -= dt; return; }
  S.elapsed += dt;
  if (!S.golden) {
    S.clock -= dt;
    if (S.clock <= 0) {
      if (S.score[0] === S.score[1]) { S.golden = true; S.clock = 0; sfx('whistle'); S.msg = 'GOLDEN GOAL! Gol berikutnya menang!'; S.msgTimer = 3; }
      else { endMatch(); return; }
    }
  }
  // power-up + chicken spawns
  S.pickupTimer -= dt;
  if (S.pickupTimer <= 0) { if (S.pickups.length < 2) spawnPickup(); S.pickupTimer = 10 + rng() * 6; }
  S.chickenTimer -= dt;
  if (S.chickenTimer <= 0) { spawnChicken(); S.chickenTimer = 16 + rng() * 10; }
  // user input
  const user = S.players.find((p) => p.isUser);
  let ix = 0, iy = 0;
  if (SHOT) { const ap = autopilotInput(user); ix = ap.x; iy = ap.y; if (ap.shoot) S.charge = Math.min(1, S.charge + dt * 2); }
  else {
    if (keys['a'] || keys['arrowleft']) ix -= 1;
    if (keys['d'] || keys['arrowright']) ix += 1;
    if (keys['w'] || keys['arrowup']) iy -= 1;
    if (keys['s'] || keys['arrowdown']) iy += 1;
    if (keys[' ']) S.charge = Math.min(1, S.charge + dt * 1.4);
    else if (S.charge > 0.15) shootBall(user, S.charge), S.charge = 0;
    if (keys['k']) { passBall(user); keys['k'] = false; }
  }
  const sprinting = !SHOT ? !!keys['shift'] : false;
  movePlayer(user, ix, iy, dt, sprinting || (SHOT && dist(user.x, user.y, S.ball.x, S.ball.y) > 120));
  if (SHOT && S.charge >= 1) { shootBall(user, 1); S.charge = 0; }
  // AI for everyone else
  for (const p of S.players) if (!p.isUser) aiMove(p, dt);
  // pickups
  for (const pk of S.pickups) {
    for (const p of S.players) {
      if (dist(p.x, p.y, pk.x, pk.y) < 30) { applyPowerup(p, pk.def); S.pickups.splice(S.pickups.indexOf(pk), 1); break; }
    }
  }
  S.pickups = S.pickups.filter((pk) => S.elapsed - pk.born < 14);
  // ball physics
  const b = S.ball;
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (b.curve > 0) { b.vy += b.curve * dt; b.curve *= (1 - dt * 0.4); }
  b.vx *= (1 - dt * 1.1); b.vy *= (1 - dt * 1.1);
  if (b.fire > 0) b.fire -= dt;
  // magnet: ball drifts to the magnet player
  for (const p of S.players) if (p.fx.magnetUntil > S.elapsed && dist(p.x, p.y, b.x, b.y) < 220) {
    b.vx += (p.x - b.x) * dt * 3; b.vy += (p.y - b.y) * dt * 3;
  }
  // walls, goals
  const cy = PITCH.y + PITCH.h / 2;
  const bigGoal = S.teamFx[0].bigGoalUntil > S.elapsed || S.teamFx[1].bigGoalUntil > S.elapsed;
  const gh = bigGoal ? GOAL_HALF + 26 : GOAL_HALF;
  if (b.x - b.r <= PITCH.x) {
    if (Math.abs(b.y - cy) < gh) doGoal(1);
    else { b.x = PITCH.x + b.r; b.vx = Math.abs(b.vx) * 0.7; }
  } else if (b.x + b.r >= PITCH.x + PITCH.w) {
    if (Math.abs(b.y - cy) < gh) doGoal(0);
    else { b.x = PITCH.x + PITCH.w - b.r; b.vx = -Math.abs(b.vx) * 0.7; }
  }
  if (b.y - b.r <= PITCH.y) { b.y = PITCH.y + b.r; b.vy = Math.abs(b.vy) * 0.7; }
  if (b.y + b.r >= PITCH.y + PITCH.h) { b.y = PITCH.y + PITCH.h - b.r; b.vy = -Math.abs(b.vy) * 0.7; }
  // player-ball contact: dribble push + steal
  for (const p of S.players) {
    const d = dist(p.x, p.y, b.x, b.y);
    if (d < p.r + b.r + 2) {
      const m = Math.hypot(b.x - p.x, b.y - p.y) || 1;
      const nx = (b.x - p.x) / m, ny = (b.y - p.y) / m;
      b.x = p.x + nx * (p.r + b.r + 2); b.y = p.y + ny * (p.r + b.r + 2);
      const push = 260 + Math.hypot(p.vx, p.vy) * 0.9;
      b.vx += nx * push * dt * 8; b.vy += ny * push * dt * 8;
      if (S.touches[p.team] !== undefined && Math.hypot(b.vx, b.vy) > 60) S.touches[p.team] += 0;
    }
  }
  // chickens wander + deflect the ball
  for (const c of S.chickens) {
    c.x += c.vx * dt; c.flap += dt * 10;
    if (c.x < PITCH.x - 30 || c.x > PITCH.x + PITCH.w + 30) S.chickens.splice(S.chickens.indexOf(c), 1);
    else if (dist(c.x, c.y, b.x, b.y) < 22) { b.vx += (rng() - 0.5) * 300; b.vy += (rng() - 0.5) * 300; S.msg = 'Ayam nabrak bola!'; S.msgTimer = 1.2; }
  }
  if (S.msgTimer > 0) S.msgTimer -= dt;
}
function movePlayer(p, ix, iy, dt, sprint) {
  if (p.frozen > 0) { p.frozen -= dt; return; }
  const m = Math.hypot(ix, iy);
  if (m > 0) { ix /= m; iy /= m; }
  let sp = p.speed;
  if (p.fx.speedUntil > S.elapsed) sp *= 1.6;
  if (p.fx.rodaUntil > S.elapsed) sp *= 1.9;
  if (S.teamFx[p.team].teamSpeedUntil > S.elapsed) sp *= 1.25;
  if (p.slowUntil > S.elapsed) sp *= 0.55;
  if (sprint && p.stamina > 0 && m > 0) { sp *= 1.45; p.stamina = Math.max(0, p.stamina - 26 * dt); }
  else p.stamina = Math.min(100, p.stamina + 9 * dt);
  const slick = p.fx.rodaUntil > S.elapsed ? 0.86 : 0.6;
  p.vx += (ix * sp - p.vx) * Math.min(1, dt * (slick * 10 + 4));
  p.vy += (iy * sp - p.vy) * Math.min(1, dt * (slick * 10 + 4));
  p.x = clamp(p.x + p.vx * dt, PITCH.x + 14, PITCH.x + PITCH.w - 14);
  p.y = clamp(p.y + p.vy * dt, PITCH.y + 14, PITCH.y + PITCH.h - 14);
}
function aiMove(p, dt) {
  const b = S.ball;
  const ownGoalX = p.team === 0 ? PITCH.x : PITCH.x + PITCH.w;
  const oppGoalX = p.team === 0 ? PITCH.x + PITCH.w : PITCH.x;
  const cy = PITCH.y + PITCH.h / 2;
  let tx, ty;
  if (p.role === 'GK') {
    tx = ownGoalX + (p.team === 0 ? 26 : -26);
    ty = clamp(b.y, cy - 70, cy + 70);
    if (dist(p.x, p.y, b.x, b.y) < 90) { tx = b.x; ty = b.y; }
  } else {
    const dBall = dist(p.x, p.y, b.x, b.y);
    const nearest = S.players.filter((q) => q.team === p.team).every((q) => q === p || dist(q.x, q.y, b.x, b.y) >= dBall);
    if (nearest && dBall < 420) { tx = b.x; ty = b.y; }
    else if (p.role === 'FW') { tx = p.hx + (oppGoalX - p.hx) * 0.25; ty = p.hy + (b.y - p.hy) * 0.2; }
    else { tx = p.hx + (b.x - p.hx) * 0.15; ty = p.hy + (b.y - p.hy) * 0.15; }
  }
  const dx = tx - p.x, dy = ty - p.y, m = Math.hypot(dx, dy);
  if (m > 6) movePlayer(p, dx / m, dy / m, dt, false);
  else { p.vx *= 0.9; p.vy *= 0.9; }
  // AI shoots when close to the opponent goal with the ball
  if (dist(p.x, p.y, b.x, b.y) < 26 && Math.abs(p.x - oppGoalX) < 330 && rng() < 0.03) shootBall(p, 0.55 + rng() * 0.45);
  // AI passes sometimes
  if (dist(p.x, p.y, b.x, b.y) < 26 && p.role !== 'GK' && rng() < 0.004) passBall(p);
}
function shootBall(p, charge) {
  const b = S.ball;
  if (dist(p.x, p.y, b.x, b.y) > 34) return;
  const oppGoalX = p.team === 0 ? PITCH.x + PITCH.w : PITCH.x;
  const cy = PITCH.y + PITCH.h / 2 + (rng() - 0.5) * 70;
  const dx = oppGoalX - p.x, dy = cy - p.y, m = Math.hypot(dx, dy) || 1;
  let power = 620 + charge * 520;
  if (p.fx.powerUntil > S.elapsed) power *= 1.7;
  if (b.fire > 0) power *= 1.25;
  b.vx = (dx / m) * power; b.vy = (dy / m) * power;
  if (p.fx.curveUntil > S.elapsed) b.curve = (rng() < 0.5 ? -1 : 1) * 420;
  S.shots[p.team] += 1;
  sfx('kick');
}
function passBall(p) {
  const b = S.ball;
  if (dist(p.x, p.y, b.x, b.y) > 34) return;
  let best = null, bd = 1e9;
  for (const q of S.players) {
    if (q.team !== p.team || q === p) continue;
    const d = dist(p.x, p.y, q.x, q.y);
    if (d > 40 && d < bd) { bd = d; best = q; }
  }
  if (!best) return;
  const dx = best.x - p.x, dy = best.y - p.y, m = Math.hypot(dx, dy) || 1;
  b.vx = (dx / m) * 480; b.vy = (dy / m) * 480;
  sfx('kick');
}

// ------------------------------------------------------------- render ----
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawPitch() {
  const st = STADIUMS[S.stadiumIdx];
  ctx.fillStyle = st.sky; ctx.fillRect(0, 0, W, H);
  // string lights
  ctx.fillStyle = '#ffd76a';
  for (let i = 0; i < 24; i++) { const x = 40 + i * 52; ctx.beginPath(); ctx.arc(x, 26 + Math.sin(i * 1.7) * 6, 3, 0, 7); ctx.fill(); }
  // stands with crowd (top + bottom)
  ctx.fillStyle = '#20242c';
  ctx.fillRect(0, 40, W, 58); ctx.fillRect(0, 622, W, 58);
  for (const c of S.crowd) {
    const y = c.y < 0.5 ? 48 + c.y * 44 : 630 + (c.y - 0.5) * 44;
    ctx.fillStyle = c.c;
    ctx.beginPath(); ctx.arc(c.x * W, y + Math.sin(S.elapsed * 3 + c.ph) * (S.goalTimer > 0 ? 3 : 1), 4, 0, 7); ctx.fill();
  }
  // warung + becak flavour at the sides
  ctx.fillStyle = '#7a4a21'; ctx.fillRect(8, 300, 44, 90); ctx.fillStyle = '#e8b04b'; ctx.fillRect(4, 292, 52, 12);
  ctx.fillStyle = '#f2f2f2'; ctx.font = 'bold 11px sans-serif'; ctx.fillText('WARUNG', 10, 340);
  ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(1252, 350, 16, 0, 7); ctx.fill();
  ctx.fillStyle = '#222'; ctx.fillRect(1232, 348, 40, 5);
  // pitch
  ctx.fillStyle = st.pitch; ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 12; i++) if (i % 2 === 0) ctx.fillRect(PITCH.x + i * (PITCH.w / 12), PITCH.y, PITCH.w / 12, PITCH.h);
  ctx.strokeStyle = st.line; ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath(); ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y); ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h); ctx.stroke();
  ctx.beginPath(); ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 70, 0, 7); ctx.stroke();
  // boxes + goals
  for (const s of [0, 1]) {
    const gx = s === 0 ? PITCH.x : PITCH.x + PITCH.w;
    ctx.strokeRect(s === 0 ? gx : gx - 150, PITCH.y + PITCH.h / 2 - 130, 150, 260);
    ctx.strokeRect(s === 0 ? gx : gx - 60, PITCH.y + PITCH.h / 2 - 90, 60, 180);
    const gh = (S.teamFx[s].bigGoalUntil > S.elapsed) ? GOAL_HALF + 26 : GOAL_HALF;
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(s === 0 ? gx - 16 : gx, PITCH.y + PITCH.h / 2 - gh, 16, gh * 2);
    ctx.strokeStyle = '#9ca3af'; ctx.lineWidth = 1;
    for (let gy = PITCH.y + PITCH.h / 2 - gh; gy < PITCH.y + PITCH.h / 2 + gh; gy += 12) {
      ctx.beginPath(); ctx.moveTo(s === 0 ? gx - 16 : gx, gy); ctx.lineTo(s === 0 ? gx : gx + 16, gy); ctx.stroke();
    }
    ctx.strokeStyle = st.line; ctx.lineWidth = 3;
  }
}
function drawPlayers() {
  for (const p of S.players) {
    const team = p.team === 0 ? TEAMS[S.teamIdx] : TEAMS[S.oppIdx];
    ctx.save();
    if (p.frozen > 0) ctx.globalAlpha = 0.55;
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 14, 14, 5, 0, 0, 7); ctx.fill();
    // body
    ctx.fillStyle = team.c1; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    ctx.strokeStyle = team.c2; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.stroke();
    // number / role
    ctx.fillStyle = team.c2; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(p.role === 'GK' ? '1' : String(p.idx + 1), p.x, p.y + 1);
    // user ring + stamina
    if (p.isUser) {
      ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 6, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(p.x - 20, p.y - 34, 40, 6);
      ctx.fillStyle = p.stamina > 25 ? '#4ade80' : '#ef4444';
      ctx.fillRect(p.x - 19, p.y - 33, 38 * (p.stamina / 100), 4);
      if (S.charge > 0) {
        ctx.fillStyle = '#ff5722'; ctx.fillRect(p.x - 20, p.y + 24, 40 * S.charge, 5);
      }
    }
    if (p.frozen > 0) { ctx.fillStyle = '#7dd3fc'; ctx.font = '16px sans-serif'; ctx.fillText('❄', p.x, p.y - 24); }
    ctx.restore();
  }
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}
function drawBall() {
  const b = S.ball;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 9, 9, 3.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = b.fire > 0 ? '#ff6b35' : '#ffffff';
  ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.stroke();
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(b.x - 3, b.y - 2, 2.4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x + 3, b.y + 3, 2.4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x + 3, b.y - 3, 1.8, 0, 7); ctx.fill();
}
function drawPickups() {
  for (const pk of S.pickups) {
    const bob = Math.sin(S.elapsed * 4 + pk.x) * 3;
    ctx.fillStyle = pk.def.c;
    ctx.beginPath(); ctx.arc(pk.x, pk.y + bob, 15, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(pk.x, pk.y + bob, 15, 0, 7); ctx.stroke();
    ctx.fillStyle = '#111'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', pk.x, pk.y + bob + 1);
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.font = '11px sans-serif';
    ctx.fillText(pk.def.name, pk.x, pk.y + bob + 26);
  }
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}
function drawChickens() {
  for (const c of S.chickens) {
    ctx.fillStyle = '#fff8e1';
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 10, 7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#e11d48'; ctx.beginPath(); ctx.arc(c.x + 8, c.y - 6, 3, 0, 7); ctx.fill();
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(c.x - 6, c.y + 6); ctx.lineTo(c.x - 9, c.y + 12 + Math.sin(c.flap) * 3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(c.x + 4, c.y + 6); ctx.lineTo(c.x + 7, c.y + 12 - Math.sin(c.flap) * 3); ctx.stroke();
  }
}
function fmtClock() {
  if (S.golden) return 'GOLDEN GOAL';
  const s = Math.max(0, Math.ceil(S.clock));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
function drawHUD() {
  const a = TEAMS[S.teamIdx], b = TEAMS[S.oppIdx];
  ctx.fillStyle = 'rgba(0,0,0,0.72)'; rr(390, 8, 500, 52, 10); ctx.fill();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = a.c1; ctx.fillText(a.short, 445, 35);
  ctx.fillStyle = '#fff'; ctx.fillText(S.score[0] + '  -  ' + S.score[1], 640, 35);
  ctx.fillStyle = b.c1; ctx.fillText(b.short, 835, 35);
  ctx.font = 'bold 16px sans-serif'; ctx.fillStyle = '#ffd76a';
  ctx.textAlign = 'left'; ctx.fillText(fmtClock(), 405, 50); ctx.textAlign = 'center';
  ctx.font = '13px sans-serif'; ctx.fillStyle = '#ddd';
  ctx.fillText(STADIUMS[S.stadiumIdx].name + '  •  ' + (S.golden ? 'Golden Goal' : '2 menit'), 700, 50);
  ctx.textAlign = 'left';
  if (S.msgTimer > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)'; rr(390, 66, 500, 28, 8); ctx.fill();
    ctx.fillStyle = '#ffe08a'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(S.msg, 640, 81); ctx.textAlign = 'left';
  }
  if (S.goalTimer > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffd700'; ctx.font = 'bold 84px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(S.goalMsg, W / 2, H / 2 - 10);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 34px sans-serif';
    ctx.fillText(S.score[0] + ' - ' + S.score[1], W / 2, H / 2 + 46);
    ctx.textAlign = 'left';
  }
  if (S.kickoffTimer > 0 && S.goalTimer <= 0) {
    ctx.fillStyle = '#fff'; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(S.elapsed < 1 ? 'KICK OFF!' : 'Siap...', W / 2, H / 2);
    ctx.textAlign = 'left';
  }
  if (S.paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 44px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('JEDA  (P untuk lanjut)', W / 2, H / 2); ctx.textAlign = 'left';
  }
  ctx.textBaseline = 'alphabetic';
}
function drawMenu() {
  const st = STADIUMS[S.stadiumIdx];
  ctx.fillStyle = st.sky; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = st.pitch; ctx.fillRect(0, 420, W, 300);
  ctx.strokeStyle = st.line; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(640, 560, 110, 0, 7); ctx.stroke();
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 64px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('KAMPUNG CUP', 640, 96);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 24px sans-serif';
  ctx.fillText('8 Tim  •  6 Stadion  •  18 Power-Up  •  5v5 Street Soccer', 640, 140);
  ctx.font = '15px sans-serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Sepak bola kampung di lapangan sawah — ada ayam nyebrang, ada becak parkir, ada warung di pinggir.', 640, 172);
  ctx.fillText('Pilih timmu (klik / tombol 1-8):', 640, 216);
  for (let i = 0; i < 8; i++) {
    const t = TEAMS[i], bx = 90 + (i % 4) * 280, by = 250 + Math.floor(i / 4) * 110;
    ctx.fillStyle = i === S.teamIdx ? '#ffffff' : 'rgba(255,255,255,0.14)';
    rr(bx, by, 260, 92, 10); ctx.fill();
    ctx.fillStyle = t.c1; rr(bx + 10, by + 10, 46, 46, 8); ctx.fill();
    ctx.fillStyle = t.c2; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(t.short, bx + 33, by + 40);
    ctx.textAlign = 'left'; ctx.fillStyle = i === S.teamIdx ? '#111' : '#fff';
    ctx.font = 'bold 16px sans-serif'; ctx.fillText(t.name, bx + 66, by + 30);
    ctx.font = '12px sans-serif'; ctx.fillStyle = i === S.teamIdx ? '#333' : '#ddd';
    ctx.fillText(t.story, bx + 66, by + 52, 186);
    ctx.fillText('Lari ' + Math.round(t.speed * 100) + '%  •  Tembak ' + Math.round(t.power * 100) + '%', bx + 66, by + 72);
    if (i === S.teamIdx) { ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 4; rr(bx, by, 260, 92, 10); ctx.stroke(); }
  }
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Stadion:  ◀  ' + st.name + '  ▶', 640, 530);
  ctx.fillStyle = '#ffd76a'; ctx.font = '15px sans-serif';
  ctx.fillText('Lawanmu: ' + TEAMS[S.oppIdx].name + '  •  Klik ◀ ▶ atau tombol [ ] untuk ganti stadion', 640, 556);
  ctx.fillStyle = '#22c55e'; rr(490, 575, 300, 65, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 26px sans-serif';
  ctx.fillText('▶  KICK OFF (Enter)', 640, 617);
  ctx.font = '14px sans-serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Gerak: WASD / panah  •  Tahan SPACE: tembak  •  K: oper  •  SHIFT: sprint  •  P: jeda  •  R: ulang', 640, 672);
  ctx.textAlign = 'left';
}
function drawEnd() {
  ctx.fillStyle = 'rgba(10,20,14,0.92)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 56px sans-serif';
  ctx.fillText('FULL TIME', 640, 130);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 40px sans-serif';
  ctx.fillText(TEAMS[S.teamIdx].short + '  ' + S.score[0] + ' - ' + S.score[1] + '  ' + TEAMS[S.oppIdx].short, 640, 200);
  ctx.fillStyle = S.winner === 0 ? '#4ade80' : S.winner === 1 ? '#f87171' : '#facc15';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(S.result, 640, 260);
  ctx.fillStyle = '#ddd'; ctx.font = '20px sans-serif';
  const poss = S.touches[0] + S.touches[1] > 0 ? Math.round((S.touches[0] / (S.touches[0] + S.touches[1])) * 100) : 50;
  ctx.fillText('Tembakan: ' + S.shots[0] + ' - ' + S.shots[1] + '    •    Penguasaan bola: ' + poss + '% - ' + (100 - poss) + '%', 640, 320);
  ctx.fillText('Stadion: ' + STADIUMS[S.stadiumIdx].name + '  •  ' + (S.golden ? 'Golden Goal' : '2 menit penuh'), 640, 356);
  ctx.fillText('18 power-up, 8 tim, 6 stadion — coba tim dan stadion lain!', 640, 392);
  ctx.fillStyle = '#22c55e'; rr(440, 560, 200, 55, 10); ctx.fill();
  ctx.fillStyle = '#334155'; rr(660, 560, 180, 55, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Main Lagi (R)', 540, 595);
  ctx.fillText('Menu (M)', 750, 595);
  ctx.textAlign = 'left';
}
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d1a12'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offX, offY);
  if (S.screen === 'menu') drawMenu();
  else if (S.screen === 'end') { drawPitch(); drawPlayers(); drawBall(); drawEnd(); }
  else {
    drawPitch(); drawPickups(); drawChickens(); drawPlayers(); drawBall();
    for (const c of S.confetti) { ctx.fillStyle = c.c; ctx.fillRect(c.x - 3, c.y - 3, 6, 6); }
    drawHUD();
  }
}

// ------------------------------------------------------- shot staging ----
function stageShot(name) {
  S.oppIdx = 3; S.teamIdx = 0; S.stadiumIdx = 0;
  if (name === 'play' || name === 'end') {
    startMatch();
    const seconds = name === 'play' ? 22 : 150;
    const maxSteps = Math.floor(seconds / STEP);
    for (let i = 0; i < maxSteps; i++) {
      step(STEP);
      if (S.screen === 'end') break;
      // nudge the sim: if nobody scored for a while, push the ball toward a goal
      if (i % 900 === 899 && S.score[0] + S.score[1] === 0) {
        S.ball.vx = (rng() < 0.5 ? -1 : 1) * 500; S.ball.vy = (rng() - 0.5) * 200;
      }
    }
    if (name === 'end' && S.screen !== 'end') endMatch();
  }
  render();
}
if (SHOT) {
  stageShot(SHOT);
} else {
  let last = performance.now();
  (function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    step(dt);
    render();
    requestAnimationFrame(loop);
  })(last);
}
