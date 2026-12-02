// Verdant Acres — render.js
// Everything the eye sees, drawn on one canvas: the grass and sky, the garden
// beds with crops at every growth stage, the watering can in the player's hand,
// the seed and harvest inventory, the season calendar, the tool belt, the pond,
// particles, and the title and end screens. No images — every plant is drawn
// from its crop's own colours, so each crop stays recognisable at each stage.

import {
  CROPS, GARDEN, GOAL_COINS, POND, SEASONS, SEASON_DAYS, STAGE_NAMES,
  TOTAL_DAYS, cropById, plotRect, seasonForDay, seasonIndexForDay,
} from './config.js';
import { isRipe, stageOf } from './world.js';

const CREAM = '#fff8e7';
const PANEL_BROWN = '#6b4a2f';
const INK = '#3d2b1a';

export function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function leaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.5, size * 0.32, size * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function fruitDot(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(x - radius * 0.3, y - radius * 0.3, radius * 0.35, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draw one crop at a growth stage, centred at (cx, cy) with the given size.
 * Stage 0 is seeds in the dirt, 1 a sprout, 2 a growing bush, 3 the ripe plant
 * with its fruit showing. Each crop has its own silhouette and fruit colour.
 */
export function drawPlant(ctx, crop, stage, cx, cy, size) {
  const s = size / 64;
  if (stage === 0) {
    ctx.fillStyle = '#e8d9a8';
    for (const [dx, dy] of [[-8, 4], [6, -2], [0, 8], [10, 6]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + dy * s, 2.6 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 8 * s);
    ctx.lineTo(cx, cy - 4 * s);
    ctx.stroke();
    leaf(ctx, cx - 6 * s, cy - 6 * s, 12 * s, -0.7, crop.leaf);
    leaf(ctx, cx + 6 * s, cy - 6 * s, 12 * s, 0.7, crop.leaf);
    return;
  }
  if (stage === 2) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 14 * s);
    ctx.lineTo(cx, cy - 6 * s);
    ctx.stroke();
    leaf(ctx, cx - 10 * s, cy + 2 * s, 16 * s, -0.9, crop.leaf);
    leaf(ctx, cx + 10 * s, cy + 2 * s, 16 * s, 0.9, crop.leaf);
    leaf(ctx, cx, cy - 8 * s, 16 * s, 0, crop.leaf);
    if (crop.id === 'sunflower') {
      ctx.strokeStyle = '#7a9a3a';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 14 * s);
      ctx.lineTo(cx, cy - 22 * s);
      ctx.stroke();
    }
    return;
  }
  // Stage 3 — ripe, each crop unmistakable.
  if (crop.id === 'lettuce') {
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(cx, cy - 2 * s, 20 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx - 6 * s, cy - 8 * s, 10 * s, 0, Math.PI * 2);
    ctx.arc(cx + 7 * s, cy + 2 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();
    leaf(ctx, cx - 16 * s, cy + 8 * s, 12 * s, -0.8, crop.leaf);
    leaf(ctx, cx + 16 * s, cy + 8 * s, 12 * s, 0.8, crop.leaf);
  } else if (crop.id === 'carrot') {
    leaf(ctx, cx - 8 * s, cy - 16 * s, 18 * s, -0.5, crop.leaf);
    leaf(ctx, cx + 2 * s, cy - 20 * s, 18 * s, 0.2, crop.leaf);
    leaf(ctx, cx + 10 * s, cy - 14 * s, 16 * s, 0.7, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(cx - 9 * s, cy - 4 * s);
    ctx.lineTo(cx + 9 * s, cy - 4 * s);
    ctx.lineTo(cx, cy + 20 * s);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'sunflower') {
    ctx.strokeStyle = '#7a9a3a';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 18 * s);
    ctx.lineTo(cx, cy - 18 * s);
    ctx.stroke();
    leaf(ctx, cx - 10 * s, cy + 6 * s, 14 * s, -0.9, crop.leaf);
    leaf(ctx, cx + 10 * s, cy + 2 * s, 14 * s, 0.9, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx, cy - 24 * s, 13 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.arc(cx, cy - 24 * s, 6.5 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'tomato') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16 * s);
    ctx.quadraticCurveTo(cx - 12 * s, cy - 6 * s, cx, cy - 18 * s);
    ctx.stroke();
    leaf(ctx, cx - 12 * s, cy - 2 * s, 14 * s, -0.8, crop.leaf);
    leaf(ctx, cx + 10 * s, cy - 10 * s, 14 * s, 0.8, crop.leaf);
    fruitDot(ctx, cx - 6 * s, cy + 2 * s, 7 * s, crop.fruit);
    fruitDot(ctx, cx + 8 * s, cy + 8 * s, 7 * s, crop.fruit);
    fruitDot(ctx, cx + 2 * s, cy - 12 * s, 6 * s, crop.fruit);
  } else if (crop.id === 'strawberry') {
    leaf(ctx, cx - 12 * s, cy + 4 * s, 16 * s, -0.7, crop.leaf);
    leaf(ctx, cx + 12 * s, cy + 4 * s, 16 * s, 0.7, crop.leaf);
    leaf(ctx, cx, cy - 6 * s, 16 * s, 0, crop.leaf);
    fruitDot(ctx, cx - 10 * s, cy + 12 * s, 6 * s, crop.fruit);
    fruitDot(ctx, cx + 9 * s, cy + 13 * s, 6 * s, crop.fruit);
    fruitDot(ctx, cx, cy + 8 * s, 5.5 * s, crop.fruit);
  } else if (crop.id === 'pumpkin') {
    leaf(ctx, cx - 16 * s, cy - 2 * s, 16 * s, -0.6, crop.leaf);
    leaf(ctx, cx + 16 * s, cy - 2 * s, 16 * s, 0.6, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8 * s, 20 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c85f0e';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4 * s);
    ctx.lineTo(cx, cy + 20 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 8 * s, cy - 2 * s);
    ctx.quadraticCurveTo(cx - 10 * s, cy + 8 * s, cx - 6 * s, cy + 18 * s);
    ctx.stroke();
  }
}

function drawWeed(ctx, x, y, size) {
  const s = size / 64;
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = 2.5 * s;
  for (const angle of [-0.5, 0, 0.5]) {
    ctx.beginPath();
    ctx.moveTo(x, y + 10 * s);
    ctx.quadraticCurveTo(x + angle * 14 * s, y, x + angle * 20 * s, y - 12 * s);
    ctx.stroke();
  }
}

function drawPest(ctx, x, y, size, time) {
  const bob = Math.sin(time * 4 + x) * 3;
  ctx.fillStyle = '#5b2d8e';
  ctx.beginPath();
  ctx.arc(x, y + bob, 7 * (size / 64), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5b2d8e';
  ctx.lineWidth = 1.5;
  for (const dx of [-6, 6]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, y + bob - 4);
    ctx.lineTo(x + dx * 1.6, y + bob - 12);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x - 2.5, y + bob - 2, 1.8, 0, Math.PI * 2);
  ctx.arc(x + 2.5, y + bob - 2, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlot(ctx, world, index, hover, time) {
  const plot = world.plots[index];
  const r = plotRect(index);
  const cx = r.x + r.width / 2;
  const cy = r.y + r.height / 2;
  ctx.save();
  roundRect(ctx, r.x, r.y, r.width, r.height, 14);
  ctx.clip();
  if (plot.kind === 'grass') {
    const grad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.height);
    grad.addColorStop(0, '#8fce62');
    grad.addColorStop(1, '#6db34e');
    ctx.fillStyle = grad;
    ctx.fillRect(r.x, r.y, r.width, r.height);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const bx = r.x + 18 + i * 22;
      ctx.beginPath();
      ctx.moveTo(bx, r.y + r.height - 18);
      ctx.lineTo(bx + 4, r.y + r.height - 34);
      ctx.stroke();
    }
  } else {
    const grad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.height);
    grad.addColorStop(0, plot.wet ? '#5d3a22' : '#8a5a3b');
    grad.addColorStop(1, plot.wet ? '#4a2e1a' : '#6f4527');
    ctx.fillStyle = grad;
    ctx.fillRect(r.x, r.y, r.width, r.height);
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(r.x + 10, r.y + i * 30);
      ctx.lineTo(r.x + r.width - 10, r.y + i * 30);
      ctx.stroke();
    }
    if (plot.wet) {
      ctx.fillStyle = 'rgba(90,160,255,0.28)';
      ctx.fillRect(r.x, r.y, r.width, r.height);
    }
  }
  if (plot.crop) {
    const crop = cropById(plot.crop);
    drawPlant(ctx, crop, stageOf(plot), cx, cy + 6, 64);
    if (isRipe(plot)) {
      const pulse = 0.5 + Math.sin(time * 3 + index) * 0.2;
      ctx.strokeStyle = `rgba(255,215,0,${pulse})`;
      ctx.lineWidth = 3;
      roundRect(ctx, r.x + 4, r.y + 4, r.width - 8, r.height - 8, 11);
      ctx.stroke();
      text(ctx, 'RIPE!', cx, r.y + 16, 13, '#ffd700', 'center');
    }
  }
  if (plot.weed) drawWeed(ctx, r.x + 20, r.y + r.height - 22, 40);
  if (plot.pest) drawPest(ctx, r.x + r.width - 24, r.y + 30, 40, time);
  ctx.restore();
  ctx.strokeStyle = hover === index ? '#ffd700' : 'rgba(61,43,26,0.45)';
  ctx.lineWidth = hover === index ? 3.5 : 2;
  roundRect(ctx, r.x, r.y, r.width, r.height, 14);
  ctx.stroke();
}

function drawPond(ctx, world, time) {
  const wave = Math.sin(time * 2) * 2;
  ctx.fillStyle = '#7cc7e8';
  ctx.beginPath();
  ctx.ellipse(POND.x + POND.width / 2, POND.y + POND.height / 2, POND.width / 2, POND.height / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a90b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(POND.x + POND.width / 2, POND.y + POND.height / 2 + wave, POND.width / 2 - 10, POND.height / 2 - 10, 0, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, 'POND — click to refill can', POND.x + POND.width / 2, POND.y - 10, 11, '#2c5f7a', 'center');
  ctx.fillStyle = '#2c5f7a';
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Water ${world.water}/10`, POND.x + POND.width / 2, POND.y + POND.height / 2);
}

function drawTopBar(ctx, world, muted) {
  ctx.fillStyle = '#3d6b35';
  ctx.fillRect(0, 0, 1280, 64);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 60, 1280, 4);
  text(ctx, '🌱 VERDANT ACRES', 20, 33, 26, '#fff8e7');
  const season = seasonForDay(world.day);
  text(ctx, `Day ${Math.min(world.day, TOTAL_DAYS)} / ${TOTAL_DAYS}`, 300, 26, 18, '#fff8e7');
  text(ctx, season.name, 300, 48, 14, season.light);
  text(ctx, `🪙 ${world.coins}`, 470, 33, 20, '#ffd700');
  text(ctx, `⚡ ${world.energy}`, 590, 33, 20, '#ffe9a8');
  text(ctx, `💧 ${world.water}/10`, 690, 33, 20, '#a8d8ff');
  ctx.fillStyle = muted ? '#8a8a8a' : '#fff8e7';
  roundRect(ctx, 1052, 12, 40, 40, 8);
  ctx.fill();
  text(ctx, muted ? '×' : '♪', 1072, 33, 22, '#3d6b35', 'center');
  ctx.fillStyle = '#ffd700';
  roundRect(ctx, 1108, 12, 156, 40, 10);
  ctx.fill();
  text(ctx, '🌙 End Day  ⏎', 1186, 33, 17, '#3d2b1a', 'center');
}

function drawCalendar(ctx, world) {
  const x0 = 240;
  const y0 = 72;
  const cellW = 29;
  const cellH = 26;
  for (let seasonIndex = 0; seasonIndex < SEASONS.length; seasonIndex += 1) {
    const season = SEASONS[seasonIndex];
    const sx = x0 + seasonIndex * (SEASON_DAYS * cellW + 6);
    text(ctx, season.name.toUpperCase(), sx + (SEASON_DAYS * cellW) / 2, y0 + 8, 10, season.color, 'center');
    for (let d = 0; d < SEASON_DAYS; d += 1) {
      const day = seasonIndex * SEASON_DAYS + d + 1;
      const cx = sx + d * cellW;
      const isToday = day === world.day;
      const isPast = day < world.day;
      ctx.fillStyle = isToday ? '#ffd700' : isPast ? season.light : '#ffffff';
      roundRect(ctx, cx, y0 + 14, cellW - 3, cellH - 4, 5);
      ctx.fill();
      ctx.strokeStyle = season.color;
      ctx.lineWidth = isToday ? 2.5 : 1;
      ctx.stroke();
      text(ctx, String(day), cx + (cellW - 3) / 2, y0 + 25, 11, isPast ? '#9a8a76' : INK, 'center');
    }
  }
}

function drawSeedShop(ctx, world, selectedSeed) {
  const x = 16;
  const y = 118;
  ctx.fillStyle = CREAM;
  roundRect(ctx, x, y, 208, 348, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_BROWN;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '🌰 SEED SHOP', x + 12, y + 18, 14, INK);
  text(ctx, 'click a row to buy · Q/E to pick', x + 12, y + 36, 10, '#8a7a66');
  CROPS.forEach((crop, i) => {
    const ry = y + 48 + i * 52;
    const selected = i === selectedSeed;
    if (selected) {
      ctx.fillStyle = '#ffe9a8';
      roundRect(ctx, x + 6, ry - 2, 196, 48, 8);
      ctx.fill();
    }
    drawPlant(ctx, crop, 3, x + 26, ry + 12, 34);
    const favoured = crop.seasons.includes(seasonForDay(world.day).name);
    text(ctx, `${crop.name}${favoured ? ' ★' : ''}`, x + 48, ry + 10, 13, INK);
    text(ctx, `${crop.days}d · sells ${crop.sell * crop.yield}c`, x + 48, ry + 28, 11, '#8a7a66');
    text(ctx, `×${world.seeds[crop.id]}`, x + 150, ry + 10, 13, INK, 'right');
    text(ctx, `${crop.seed}c`, x + 196, ry + 10, 13, '#b8860b', 'right');
    text(ctx, 'BUY', x + 196, ry + 28, 10, '#2e7d32', 'right');
  });
  // Harvest inventory below the shop.
  const hy = y + 364;
  ctx.fillStyle = CREAM;
  roundRect(ctx, x, hy, 208, 168, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_BROWN;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '🧺 HARVESTED', x + 12, hy + 18, 14, INK);
  let row = 0;
  let hidden = 0;
  for (const crop of CROPS) {
    if (world.harvest[crop.id] <= 0) continue;
    if (row >= 5) { hidden += 1; continue; }
    drawPlant(ctx, crop, 3, x + 26, hy + 38 + row * 20, 24);
    text(ctx, `${crop.name} ×${world.harvest[crop.id]}`, x + 44, hy + 38 + row * 20, 12, INK);
    row += 1;
  }
  if (row === 0) text(ctx, 'Nothing picked yet —', x + 12, hy + 44, 12, '#8a7a66');
  if (row === 0) text(ctx, 'harvest a ripe crop!', x + 12, hy + 62, 12, '#8a7a66');
  if (hidden > 0) text(ctx, `…and ${hidden} more kind${hidden === 1 ? '' : 's'}`, x + 12, hy + 38 + row * 20, 12, '#8a7a66');
  text(ctx, `Total sold: ${world.sold} · earned ${world.earned}c`, x + 12, hy + 156, 11, '#8a7a66');
}

function drawToolBelt(ctx, world, tool, selectedSeed) {
  const x = 1096;
  const y = 118;
  ctx.fillStyle = CREAM;
  roundRect(ctx, x, y, 168, 330, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_BROWN;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '🧰 TOOLS  (1–5)', x + 12, y + 18, 14, INK);
  const tools = [
    { id: 'hoe', label: 'Hoe', icon: '⛏️' },
    { id: 'seeds', label: 'Seeds', icon: '🌰' },
    { id: 'can', label: 'Watering Can', icon: '🚿' },
    { id: 'basket', label: 'Harvest Basket', icon: '🧺' },
    { id: 'net', label: 'Bug Net', icon: '🕸️' },
  ];
  tools.forEach((entry, i) => {
    const ry = y + 34 + i * 56;
    if (tool === entry.id) {
      ctx.fillStyle = '#ffe9a8';
      roundRect(ctx, x + 6, ry - 2, 156, 50, 8);
      ctx.fill();
    }
    text(ctx, entry.icon, x + 22, ry + 22, 20, INK, 'center');
    text(ctx, `${i + 1}  ${entry.label}`, x + 42, ry + 22, 13, INK);
  });
  // Selected seed + goal.
  const gy = y + 330 + 16;
  ctx.fillStyle = CREAM;
  roundRect(ctx, x, gy, 168, 150, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_BROWN;
  ctx.lineWidth = 2;
  ctx.stroke();
  const crop = CROPS[selectedSeed];
  text(ctx, 'PLANTING', x + 12, gy + 18, 12, '#8a7a66');
  drawPlant(ctx, crop, 3, x + 30, gy + 48, 40);
  text(ctx, crop.name, x + 56, gy + 40, 14, INK);
  // Wrap the blurb into the narrow column beside the plant icon.
  ctx.font = 'bold 10px "Trebuchet MS", "Segoe UI", sans-serif';
  const words = crop.blurb.split(' ');
  let line = '';
  let lineY = gy + 58;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > 96 && line) {
      text(ctx, line, x + 56, lineY, 10, '#8a7a66');
      line = word;
      lineY += 12;
    } else {
      line = trial;
    }
  }
  if (line) text(ctx, line, x + 56, lineY, 10, '#8a7a66');
  text(ctx, `${crop.days} days · ${crop.sell * crop.yield}c a harvest`, x + 12, gy + 100, 11, INK);
  text(ctx, `Goal: ${GOAL_COINS} coins by Day ${TOTAL_DAYS}`, x + 12, gy + 116, 11, INK);
  const progress = Math.min(1, world.coins / GOAL_COINS);
  ctx.fillStyle = '#e0d5c0';
  roundRect(ctx, x + 12, gy + 130, 144, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#7ec850';
  roundRect(ctx, x + 12, gy + 130, 144 * progress, 12, 6);
  ctx.fill();
}

function drawCursorTool(ctx, ui) {
  const { mouse, tool, selectedSeed } = ui;
  if (!mouse || mouse.x < GARDEN.originX || mouse.x > 1080 || mouse.y < GARDEN.originY - 20 || mouse.y > 700) return;
  const x = mouse.x;
  const y = mouse.y;
  ctx.save();
  ctx.globalAlpha = 0.95;
  if (tool === 'can') {
    // A blue watering can in hand, tilted over the plot.
    ctx.fillStyle = '#3f8fd2';
    roundRect(ctx, x - 6, y - 26, 26, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#2c6aa8';
    ctx.fillRect(x + 18, y - 24, 4, 14);
    ctx.strokeStyle = '#2c6aa8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 20);
    ctx.lineTo(x - 22, y - 8);
    ctx.stroke();
    ctx.fillStyle = '#7cc7e8';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(x - 24 + i * 5, y - 2 + i * 6, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, '💧', x + 30, y - 14, 14, INK);
  } else if (tool === 'hoe') {
    ctx.strokeStyle = '#8a5a3b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y - 26);
    ctx.lineTo(x + 10, y - 6);
    ctx.stroke();
    ctx.fillStyle = '#b0bec5';
    ctx.beginPath();
    ctx.moveTo(x + 10, y - 6);
    ctx.lineTo(x + 22, y - 2);
    ctx.lineTo(x + 18, y + 6);
    ctx.lineTo(x + 6, y + 2);
    ctx.closePath();
    ctx.fill();
  } else if (tool === 'seeds') {
    const crop = CROPS[selectedSeed];
    drawPlant(ctx, crop, 1, x + 4, y - 6, 30);
    text(ctx, '🌰', x + 22, y - 10, 14, INK);
  } else if (tool === 'basket') {
    ctx.fillStyle = '#b07a3f';
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 12);
    ctx.lineTo(x + 14, y - 12);
    ctx.lineTo(x + 10, y + 4);
    ctx.lineTo(x - 10, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y - 12, 10, Math.PI, 0);
    ctx.stroke();
  } else if (tool === 'net') {
    ctx.strokeStyle = '#8a5a3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 12);
    ctx.lineTo(x + 6, y - 6);
    ctx.stroke();
    ctx.strokeStyle = '#9a9a9a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 12, y - 12, 11, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, floats) {
  for (const f of floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    text(ctx, f.text, f.x, f.y, 15, f.color, 'center');
  }
  ctx.globalAlpha = 1;
}

function drawMessageBar(ctx, world) {
  ctx.fillStyle = 'rgba(61,43,26,0.85)';
  roundRect(ctx, 16, 766, 1248, 26, 8);
  ctx.fill();
  text(ctx, world.lastMessage, 28, 780, 13, '#fff8e7');
}

function drawTitleCard(ctx, world) {
  ctx.fillStyle = 'rgba(30,50,25,0.55)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = CREAM;
  roundRect(ctx, 340, 180, 600, 380, 18);
  ctx.fill();
  ctx.strokeStyle = PANEL_BROWN;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '🌱 VERDANT ACRES 🌱', 640, 240, 38, '#3d6b35', 'center');
  text(ctx, 'A cosy little gardening game', 640, 282, 18, INK, 'center');
  text(ctx, 'Till the soil. Plant seeds. Water them. Harvest the ripe ones.', 640, 322, 15, INK, 'center');
  text(ctx, 'Mind the weeds and aphids — and the seasons.', 640, 346, 15, INK, 'center');
  text(ctx, `Earn ${GOAL_COINS} coins before Day ${TOTAL_DAYS} ends to win the Harvest Festival.`, 640, 370, 15, INK, 'center');
  text(ctx, 'Click a tool (or press 1–5), then click a plot.', 640, 404, 14, '#8a7a66', 'center');
  text(ctx, 'Q / E pick a seed · Space ends the day · M mutes', 640, 428, 14, '#8a7a66', 'center');
  ctx.fillStyle = '#7ec850';
  roundRect(ctx, 490, 462, 300, 52, 12);
  ctx.fill();
  text(ctx, '▶  Start Gardening', 640, 489, 20, '#ffffff', 'center');
  text(ctx, `Best: ${world.coins} coins banked so far`, 640, 540, 12, '#8a7a66', 'center');
}

function drawEndCard(ctx, world) {
  ctx.fillStyle = 'rgba(30,50,25,0.6)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = CREAM;
  roundRect(ctx, 340, 200, 600, 340, 18);
  ctx.fill();
  ctx.strokeStyle = PANEL_BROWN;
  ctx.lineWidth = 3;
  ctx.stroke();
  if (world.won) {
    text(ctx, '🎉 HARVEST FESTIVAL! 🎉', 640, 260, 34, '#3d6b35', 'center');
    text(ctx, `You earned ${world.coins} coins — the village feasts`, 640, 302, 17, INK, 'center');
    text(ctx, 'on your pumpkins, tomatoes and strawberries!', 640, 326, 17, INK, 'center');
  } else {
    text(ctx, '🍂 THE SEASON ENDS', 640, 260, 34, '#8a7a66', 'center');
    text(ctx, `You earned ${world.coins} coins — ${GOAL_COINS - world.coins} short of the festival.`, 640, 302, 17, INK, 'center');
    text(ctx, 'Plant earlier, water every night, and mind the seasons.', 640, 326, 17, INK, 'center');
  }
  text(ctx, `Planted ${world.planted} · Harvested ${world.harvested} · Weeds pulled ${world.weedsPulled} · Aphids netted ${world.pestsNetted}`, 640, 368, 13, INK, 'center');
  text(ctx, `Total earned: ${world.earned} coins · Crops sold: ${world.sold}`, 640, 392, 13, INK, 'center');
  ctx.fillStyle = '#7ec850';
  roundRect(ctx, 440, 424, 180, 48, 12);
  ctx.fill();
  text(ctx, '↻  Play Again', 530, 449, 17, '#ffffff', 'center');
  ctx.fillStyle = '#e07b39';
  roundRect(ctx, 660, 424, 180, 48, 12);
  ctx.fill();
  text(ctx, '🌻  Keep Gardening', 750, 449, 17, '#ffffff', 'center');
  text(ctx, 'Press R to restart', 640, 506, 12, '#8a7a66', 'center');
}

function drawHelpCard(ctx) {
  ctx.fillStyle = 'rgba(30,50,25,0.6)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = CREAM;
  roundRect(ctx, 390, 170, 500, 400, 18);
  ctx.fill();
  ctx.strokeStyle = PANEL_BROWN;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'HOW TO PLAY', 640, 210, 26, '#3d6b35', 'center');
  const lines = [
    '1  Hoe — till grass into soil, pull weeds.',
    '2  Seeds — plant the picked seed in tilled soil.',
    '3  Watering Can — water a plot; only wet crops',
    '     grow overnight. Refill at the pond.',
    '4  Harvest Basket — pick ripe crops, sell at once.',
    '5  Bug Net — shoo aphids off before they eat a crop.',
    '',
    'Crops grow overnight when watered. In-season',
    'crops grow twice as fast; winter barely grows.',
    'Weeds slow growth; aphids eat a crop in 2 days.',
    'Each action costs 1 energy — 20 a day.',
    '',
    'Q / E change seed · Space ends the day · M mute',
  ];
  lines.forEach((line, i) => text(ctx, line, 420, 248 + i * 24, 14, INK));
  text(ctx, 'Press H to close', 640, 548, 13, '#8a7a66', 'center');
}

/** The one entry point: draw the whole frame for the given UI state. */
export function drawScene(ctx, ui) {
  const { world, time } = ui;
  const season = seasonForDay(world.day);
  // Sky and grass.
  const sky = ctx.createLinearGradient(0, 0, 0, 800);
  sky.addColorStop(0, season.name === 'Winter' ? '#b8d4e8' : '#bfe3a0');
  sky.addColorStop(0.12, '#a5d68a');
  sky.addColorStop(1, '#7fb95e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 800);
  // Garden lawn behind the beds.
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  roundRect(ctx, GARDEN.originX - 16, GARDEN.originY - 16, 838 + 32, 554 + 32, 18);
  ctx.fill();

  drawTopBar(ctx, world, ui.muted);
  drawCalendar(ctx, world);
  drawSeedShop(ctx, world, ui.selectedSeed);
  drawToolBelt(ctx, world, ui.tool, ui.selectedSeed);
  for (let i = 0; i < world.plots.length; i += 1) drawPlot(ctx, world, i, ui.hover, time);
  drawPond(ctx, world, time);
  drawParticles(ctx, ui.particles);
  drawFloats(ctx, ui.floats);
  drawCursorTool(ctx, ui);
  drawMessageBar(ctx, world);

  if (ui.screen === 'title') drawTitleCard(ctx, world);
  else if (ui.screen === 'over') drawEndCard(ctx, world);
  if (ui.showHelp) drawHelpCard(ctx);

  // Screen-reader status line (updated by main.js through the DOM).
  const status = document.getElementById('status');
  if (status) {
    status.textContent = `Day ${world.day} of ${TOTAL_DAYS}, ${season.name}. ${world.coins} coins, ${world.energy} energy, can ${world.water} of 10. ${world.lastMessage}`;
  }
}

export { CROPS, SEASONS, STAGE_NAMES };
