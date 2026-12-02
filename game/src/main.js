// Verdant Acres — main.js
// The wiring: the game loop, input handling, particles and floating text, the
// title and end screens, and the ?shot= staging used for screenshots. The
// garden's rules live in world.js, the drawing in render.js — this file only
// connects them to the browser.

import { CROPS, TOTAL_DAYS } from './config.js';
import { GardenAudio } from './audio.js';
import { canvasPoint, clickIntent, hoverPlot, keyIntent } from './input.js';
import { drawScene } from './render.js';
import { stageShot } from './shots.js';
import {
  buySeed, endDay, harvestPlot, keepGardening, netPlot, newWorld,
  plantSeed, refillCan, tillPlot, waterPlot,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = new GardenAudio();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));
const liveSeed = Number.isFinite(seedParam) && seedParam > 0
  ? seedParam
  : (Date.now() % 2147483647) + 1;

function freshUi() {
  return {
    world: newWorld(liveSeed),
    tool: 'can',
    selectedSeed: 0,
    hover: -1,
    mouse: { x: 640, y: 400 },
    particles: [],
    floats: [],
    screen: 'title',
    muted: false,
    showHelp: false,
    time: 0,
  };
}

let ui = freshUi();
let shotMode = false;

if (shotName) {
  const staged = stageShot(shotName);
  if (staged) {
    ui = staged;
    shotMode = true;
  }
}

function playSound(name) {
  if (ui.muted) return;
  audio.ensure();
  if (typeof audio[name] === 'function') audio[name]();
}

function spawnParticles(kind, x, y) {
  const colours = { water: '#7cc7e8', plant: '#8fce62', harvest: '#ffd700', till: '#8a5a3b', net: '#b39ddb' };
  for (let i = 0; i < 12; i += 1) {
    ui.particles.push({
      x: x + (Math.random() - 0.5) * 40,
      y: y + (Math.random() - 0.5) * 20,
      vx: (Math.random() - 0.5) * 60,
      vy: -20 - Math.random() * 50,
      life: 0.7,
      maxLife: 0.7,
      color: colours[kind] || '#ffffff',
      size: 2 + Math.random() * 3,
    });
  }
}

function spawnFloat(x, y, text, color) {
  ui.floats.push({ x, y, text, life: 1.1, maxLife: 1.1, color });
}

function plotCentre(index) {
  const cols = 6;
  const col = index % cols;
  const row = Math.floor(index / cols);
  return {
    x: 240 + col * (128 + 14) + 64,
    y: 132 + row * (128 + 14) + 64,
  };
}

function applyResult(result, index) {
  if (!result) return;
  if (result.sound) playSound(result.sound);
  if (!result.ok || !result.effect) return;
  const centre = index === undefined ? { x: 640, y: 400 } : plotCentre(index);
  if (result.effect === 'harvest') {
    spawnParticles('harvest', centre.x, centre.y);
    spawnFloat(centre.x, centre.y - 40, `+${result.coins} coins`, '#ffd700');
    playSound('coin');
  } else if (result.effect === 'water') {
    spawnParticles('water', centre.x, centre.y - 10);
  } else if (result.effect === 'plant') {
    spawnParticles('plant', centre.x, centre.y);
  } else if (result.effect === 'till' || result.effect === 'weed') {
    spawnParticles('till', centre.x, centre.y + 20);
  } else if (result.effect === 'net') {
    spawnParticles('net', centre.x, centre.y);
  }
}

function useToolOnPlot(index) {
  const world = ui.world;
  let result;
  if (ui.tool === 'hoe') result = tillPlot(world, index);
  else if (ui.tool === 'seeds') result = plantSeed(world, index, CROPS[ui.selectedSeed].id);
  else if (ui.tool === 'can') result = waterPlot(world, index);
  else if (ui.tool === 'basket') result = harvestPlot(world, index);
  else if (ui.tool === 'net') result = netPlot(world, index);
  applyResult(result, index);
}

function endTheDay() {
  if (ui.screen !== 'play') return;
  const result = endDay(ui.world);
  if (!result.ok) return;
  playSound(result.sound);
  if (result.over) {
    ui.screen = 'over';
    if (result.won) playSound('winJingle');
  }
}

function restart() {
  ui = freshUi();
  ui.screen = 'play';
  audio.ensure();
  audio.startMusic();
}

function handleClick(x, y) {
  audio.ensure();
  audio.startMusic();
  if (ui.screen === 'title') {
    // The big Start button, or anywhere, begins the game.
    if (x >= 490 && x <= 790 && y >= 462 && y <= 514) {
      ui.screen = 'play';
      playSound('dayJingle');
    }
    return;
  }
  if (ui.screen === 'over') {
    if (x >= 440 && x <= 620 && y >= 424 && y <= 472) restart();
    else if (x >= 660 && x <= 840 && y >= 424 && y <= 472) {
      keepGardening(ui.world);
      ui.screen = 'play';
    }
    return;
  }
  const intent = clickIntent(x, y);
  if (intent.type === 'mute') {
    ui.muted = !ui.muted;
    audio.setMuted(ui.muted);
  } else if (intent.type === 'endDay') {
    endTheDay();
  } else if (intent.type === 'tool') {
    ui.tool = intent.id;
    playSound('plant');
  } else if (intent.type === 'seed') {
    const crop = CROPS[intent.row];
    const result = buySeed(ui.world, crop.id);
    if (result.ok) {
      ui.selectedSeed = intent.row;
      playSound('coin');
    } else {
      playSound('error');
    }
  } else if (intent.type === 'pond') {
    applyResult(refillCan(ui.world));
  } else if (intent.type === 'plot') {
    useToolOnPlot(intent.index);
  }
}

canvas.addEventListener('mousemove', (event) => {
  const point = canvasPoint(event, canvas);
  ui.mouse = point;
  ui.hover = hoverPlot(point.x, point.y);
});

canvas.addEventListener('click', (event) => {
  const point = canvasPoint(event, canvas);
  handleClick(point.x, point.y);
});

canvas.addEventListener('contextmenu', (event) => event.preventDefault());

window.addEventListener('keydown', (event) => {
  const intent = keyIntent(event);
  if (intent.type === 'none') return;
  if (intent.type === 'tool') {
    ui.tool = intent.id;
    playSound('plant');
  } else if (intent.type === 'cycleSeed') {
    ui.selectedSeed = (ui.selectedSeed + intent.direction + CROPS.length) % CROPS.length;
  } else if (intent.type === 'endDay') {
    audio.ensure();
    endTheDay();
  } else if (intent.type === 'mute') {
    ui.muted = !ui.muted;
    audio.setMuted(ui.muted);
  } else if (intent.type === 'restart') {
    restart();
  } else if (intent.type === 'help') {
    ui.showHelp = !ui.showHelp;
  }
  if (intent.type === 'endDay' || intent.type === 'tool') event.preventDefault();
});

function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  canvas.width = 1280;
  canvas.height = 800;
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(800 * scale)}px`;
}

window.addEventListener('resize', fitCanvas);
fitCanvas();

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  ui.time += dt;
  for (const p of ui.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 120 * dt;
    p.life -= dt;
  }
  ui.particles = ui.particles.filter((p) => p.life > 0);
  for (const f of ui.floats) {
    f.y -= 24 * dt;
    f.life -= dt;
  }
  ui.floats = ui.floats.filter((f) => f.life > 0);
  drawScene(ctx, ui);
  if (!shotMode) window.requestAnimationFrame(frame);
}

if (shotMode) {
  // Staged shots render one deterministic frame and stop.
  drawScene(ctx, ui);
  document.title = `Verdant Acres — shot ${shotName}`;
} else {
  window.requestAnimationFrame(frame);
}

// Test hook: the play-test drives the real game through this handle.
window.__verdant = {
  ui: () => ui,
  world: () => ui.world,
  click: (x, y) => handleClick(x, y),
  key: (key) => window.dispatchEvent(new KeyboardEvent('keydown', { key })),
  endDay: () => endTheDay(),
  restart: () => restart(),
  totalDays: TOTAL_DAYS,
};
