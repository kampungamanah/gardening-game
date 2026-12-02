// Verdant Acres — input.js
// Mouse and keyboard: where the pointer is, what it clicked, which tool the
// keys pick. It reports clicks as named intents (plot, shop seed, pond, end day,
// tool) so main.js can act on them without knowing pixel geometry.

import { GARDEN, POND, TOOLS, plotAt } from './config.js';

const TOP_BAR = { x: 0, y: 0, width: 1280, height: 64 };
const END_DAY_BUTTON = { x: 1108, y: 12, width: 156, height: 40 };
const MUTE_BUTTON = { x: 1052, y: 12, width: 40, height: 40 };
const SEED_PANEL = { x: 16, y: 118, width: 208, height: 348 };
const TOOL_PANEL = { x: 1096, y: 118, width: 168, height: 330 };

export function pointInRect(x, y, rect) {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

export function seedRowAt(x, y) {
  if (!pointInRect(x, y, SEED_PANEL)) return -1;
  const row = Math.floor((y - SEED_PANEL.y - 34) / 52);
  return row >= 0 && row < 6 ? row : -1;
}

export function toolAt(x, y) {
  if (!pointInRect(x, y, TOOL_PANEL)) return null;
  const row = Math.floor((y - TOOL_PANEL.y - 34) / 56);
  return row >= 0 && row < TOOLS.length ? TOOLS[row].id : null;
}

export function canvasPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

/**
 * Turn a click into an intent. Intents: {type:'plot', index}, {type:'seed', row},
 * {type:'pond'}, {type:'endDay'}, {type:'mute'}, {type:'tool', id}, {type:'none'}.
 */
export function clickIntent(x, y) {
  if (pointInRect(x, y, MUTE_BUTTON)) return { type: 'mute' };
  if (pointInRect(x, y, END_DAY_BUTTON)) return { type: 'endDay' };
  const tool = toolAt(x, y);
  if (tool) return { type: 'tool', id: tool };
  const seedRow = seedRowAt(x, y);
  if (seedRow >= 0) return { type: 'seed', row: seedRow };
  if (pointInRect(x, y, POND)) return { type: 'pond' };
  const plot = plotAt(x, y);
  if (plot) return { type: 'plot', index: plot.index };
  return { type: 'none' };
}

/** Keyboard shortcuts: 1-5 tools, Q/E cycle seed, Space end day, M mute, R restart. */
export function keyIntent(event) {
  const key = event.key.toLowerCase();
  if (key >= '1' && key <= '5') return { type: 'tool', id: TOOLS[Number(key) - 1].id };
  if (key === 'q') return { type: 'cycleSeed', direction: -1 };
  if (key === 'e') return { type: 'cycleSeed', direction: 1 };
  if (key === ' ' || key === 'enter') return { type: 'endDay' };
  if (key === 'm') return { type: 'mute' };
  if (key === 'r') return { type: 'restart' };
  if (key === 'h') return { type: 'help' };
  return { type: 'none' };
}

export function hoverPlot(x, y) {
  const plot = plotAt(x, y);
  return plot ? plot.index : -1;
}

export { END_DAY_BUTTON, GARDEN, MUTE_BUTTON, POND, SEED_PANEL, TOOL_PANEL, TOP_BAR };
