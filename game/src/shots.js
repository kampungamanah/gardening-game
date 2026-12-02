// Verdant Acres — shots.js
// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of days, steered by a
// simple gardener autopilot (harvest the ripe, net the aphids, pull the weeds,
// plant the best in-season crop, water everything wet-able), so every frame is
// what a real game looks like and the same seed always gives the same frame.

import { CROPS, TOTAL_DAYS, cropById, inSeason, plotRect } from './config.js';
import {
  buySeed, endDay, harvestPlot, isRipe, netPlot, newWorld, plantSeed,
  refillCan, tillPlot, waterPlot,
} from './world.js';

const SEED = 7;

/** The best crop to plant today: in-season first, then fastest payoff. */
function bestCropFor(world) {
  const scored = CROPS.map((crop) => ({
    crop,
    score: (inSeason(crop, world.day) ? 100 : 0) + (crop.sell * crop.yield) / crop.days,
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored[0].crop;
}

/** One day of honest gardening, in priority order, inside the energy budget. */
function autopilotDay(world) {
  // 1. Harvest everything ripe.
  for (let i = 0; i < world.plots.length; i += 1) {
    if (isRipe(world.plots[i])) harvestPlot(world, i);
  }
  // 2. Net every aphid.
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].pest) netPlot(world, i);
  }
  // 3. Pull weeds off empty plots.
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.weed && !plot.crop) tillPlot(world, i);
  }
  // 4. Till a few grass plots, if any energy is left after planting below.
  // 5. Plant the best in-season crop on every empty tilled plot.
  const best = bestCropFor(world);
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.kind === 'soil' && !plot.crop && !plot.weed) {
      if (world.seeds[best.id] <= 0) buySeed(world, best.id);
      plantSeed(world, i, best.id);
    }
  }
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.kind === 'grass' && !plot.weed && world.energy > 6) tillPlot(world, i);
  }
  // 6. Water every plot that has a crop and is dry, refilling at the pond.
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.crop && !plot.wet) {
      if (world.water <= 0 && !refillCan(world).ok) break;
      waterPlot(world, i);
    }
  }
}

/** Tend the garden for one day without planting anything new, then sleep. */
function tendAndSleep(world) {
  for (let i = 0; i < world.plots.length; i += 1) {
    if (isRipe(world.plots[i])) harvestPlot(world, i);
  }
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].pest) netPlot(world, i);
  }
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.crop && !plot.wet) {
      if (world.water <= 0 && !refillCan(world).ok) break;
      waterPlot(world, i);
    }
  }
  endDay(world);
}

/** Play forward until the world reaches `targetDay` (1-based). */
function playToDay(world, targetDay) {
  // Day 1 starts with a small mixed planting so early shots show variety.
  const firstDayMix = ['lettuce', 'carrot', 'tomato', 'sunflower', 'strawberry', 'pumpkin'];
  for (let i = 0; i < firstDayMix.length; i += 1) {
    const plotIndex = i * 2;
    tillPlot(world, plotIndex);
    if (world.seeds[firstDayMix[i]] <= 0) buySeed(world, firstDayMix[i]);
    plantSeed(world, plotIndex, firstDayMix[i]);
  }
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].crop) waterPlot(world, i);
  }
  while (world.day < targetDay && !world.over) {
    endDay(world);
    if (world.day >= targetDay) break;
    autopilotDay(world);
  }
  return world;
}

function waterDroplets(cx, cy) {
  const drops = [];
  for (let i = 0; i < 9; i += 1) {
    drops.push({
      x: cx - 20 + i * 5,
      y: cy - 30 + (i % 3) * 10,
      vx: 0,
      vy: 0,
      life: 1,
      maxLife: 1,
      color: '#7cc7e8',
      size: 3,
    });
  }
  return drops;
}

function baseUi(world, extra) {
  return {
    world,
    tool: 'can',
    selectedSeed: 2,
    hover: -1,
    mouse: null,
    particles: [],
    floats: [],
    screen: 'play',
    muted: true,
    showHelp: false,
    time: 1.2,
    ...extra,
  };
}

/** Build the UI state for one named shot. Returns null for unknown names. */
export function stageShot(name) {
  if (name === 'start') {
    const world = playToDay(newWorld(SEED), 4);
    const rect = plotRect(7);
    return baseUi(world, {
      hover: 7,
      mouse: { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 - 10 },
      particles: waterDroplets(rect.x + rect.width / 2, rect.y + rect.height / 2),
      floats: [{ x: rect.x + 64, y: rect.y + rect.height - 12, text: '+watered', life: 1, maxLife: 1, color: '#bfe6ff' }],
    });
  }
  if (name === 'play') {
    const world = playToDay(newWorld(SEED), 12);
    // One more night of growth without replanting, so the frame shows crops
    // at several stages instead of a field of fresh seeds.
    tendAndSleep(world);
    const rect = plotRect(10);
    return baseUi(world, {
      hover: 10,
      selectedSeed: 3,
      mouse: { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 - 10 },
      particles: waterDroplets(rect.x + rect.width / 2, rect.y + rect.height / 2),
      floats: [{ x: rect.x + 64, y: rect.y + rect.height - 12, text: '+watered', life: 1, maxLife: 1, color: '#bfe6ff' }],
    });
  }
  if (name === 'end') {
    const world = playToDay(newWorld(SEED), TOTAL_DAYS);
    while (!world.over) {
      autopilotDay(world);
      endDay(world);
    }
    return baseUi(world, { screen: 'over', tool: 'basket', mouse: null });
  }
  return null;
}

export const SHOT_NAMES = ['start', 'play', 'end'];
