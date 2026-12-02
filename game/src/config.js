// Verdant Acres — config.js
// Every tunable number of the game lives here: the garden's size, the crops and
// their schedules and prices, the seasons and their calendar, the tools, and the
// economy. Nothing in this file touches the canvas or the DOM.

export const VIEW = { width: 1280, height: 800 };

export const GARDEN = {
  cols: 6,
  rows: 4,
  originX: 240,
  originY: 132,
  plotWidth: 128,
  plotHeight: 128,
  gapX: 14,
  gapY: 14,
};

export const POND = { x: 1000, y: 706, width: 78, height: 58 };

export const SEASON_DAYS = 7;
export const TOTAL_DAYS = 28;
export const GOAL_COINS = 1000;
export const START_COINS = 45;
export const START_ENERGY = 20;
export const CAN_CAPACITY = 10;

export const SEASONS = [
  { name: 'Spring', color: '#7ec850', light: '#cdeeb0', dayStart: 1 },
  { name: 'Summer', color: '#f2b705', light: '#fde9a8', dayStart: 8 },
  { name: 'Autumn', color: '#e07b39', light: '#f7c9a4', dayStart: 15 },
  { name: 'Winter', color: '#7fb3d5', light: '#cfe4f2', dayStart: 22 },
];

/** Crops: days to mature, seed price, sale price, favoured seasons, yield. */
export const CROPS = [
  {
    id: 'lettuce', name: 'Lettuce', seed: 3, sell: 7, days: 3, yield: 2,
    seasons: ['Spring', 'Autumn'], leaf: '#8fce62', fruit: '#b8e986',
    blurb: 'Fast and forgiving. Three days, two heads.',
  },
  {
    id: 'carrot', name: 'Carrot', seed: 5, sell: 11, days: 4, yield: 2,
    seasons: ['Spring', 'Summer'], leaf: '#4da34a', fruit: '#f08a24',
    blurb: 'Sweet roots. Loves spring sun.',
  },
  {
    id: 'sunflower', name: 'Sunflower', seed: 6, sell: 14, days: 4, yield: 1,
    seasons: ['Summer'], leaf: '#5da24a', fruit: '#f7c948',
    blurb: 'Tall, bright, and a summer specialist.',
  },
  {
    id: 'tomato', name: 'Tomato', seed: 8, sell: 18, days: 5, yield: 3,
    seasons: ['Summer'], leaf: '#3f8f3a', fruit: '#e23b2e',
    blurb: 'A vine that pays in threes — in summer.',
  },
  {
    id: 'strawberry', name: 'Strawberry', seed: 12, sell: 26, days: 6, yield: 2,
    seasons: ['Spring', 'Summer'], leaf: '#3c8a44', fruit: '#ef4d6d',
    blurb: 'Slow, sweet, and worth the wait.',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', seed: 15, sell: 34, days: 8, yield: 1,
    seasons: ['Autumn'], leaf: '#4a7d3a', fruit: '#ef7d1a',
    blurb: 'The autumn jackpot. Eight long days.',
  },
];

export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', cost: 1, blurb: 'Till grass into soil. Clears weeds too.' },
  { id: 'seeds', name: 'Seeds', key: '2', cost: 1, blurb: 'Plant the selected seed in tilled soil.' },
  { id: 'can', name: 'Watering Can', key: '3', cost: 1, blurb: 'Water a plot. Crops only grow when wet.' },
  { id: 'basket', name: 'Harvest Basket', key: '4', cost: 1, blurb: 'Pick ripe crops and sell them.' },
  { id: 'net', name: 'Bug Net', key: '5', cost: 1, blurb: 'Shoo aphids off a crop before they eat it.' },
];

/** Growth stage names, shown on the plot tooltip. */
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Ripe'];

/** How much a plot's growth advances overnight: watered, in-season, out of season. */
export const GROWTH = { wateredInSeason: 2, watered: 1, dry: 0 };

/** Chances rolled once per plot each night (seeded). */
export const NIGHT = {
  weedChance: 0.10,
  pestChance: 0.09,
  pestEatDays: 2,
};

export const ENERGY = { action: 1, dayStart: 20 };

export function cropById(id) {
  return CROPS.find((crop) => crop.id === id);
}

export function seasonForDay(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / SEASON_DAYS));
  return SEASONS[index];
}

export function seasonIndexForDay(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / SEASON_DAYS));
}

export function inSeason(crop, day) {
  return crop.seasons.includes(seasonForDay(day).name);
}

export function plotAt(x, y) {
  const col = Math.floor((x - GARDEN.originX + GARDEN.gapX / 2) / (GARDEN.plotWidth + GARDEN.gapX));
  const row = Math.floor((y - GARDEN.originY + GARDEN.gapY / 2) / (GARDEN.plotHeight + GARDEN.gapY));
  if (col < 0 || col >= GARDEN.cols || row < 0 || row >= GARDEN.rows) return null;
  const px = GARDEN.originX + col * (GARDEN.plotWidth + GARDEN.gapX);
  const py = GARDEN.originY + row * (GARDEN.plotHeight + GARDEN.gapY);
  if (x < px || x > px + GARDEN.plotWidth || y < py || y > py + GARDEN.plotHeight) return null;
  return { col, row, index: row * GARDEN.cols + col };
}

export function plotRect(index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  return {
    x: GARDEN.originX + col * (GARDEN.plotWidth + GARDEN.gapX),
    y: GARDEN.originY + row * (GARDEN.plotHeight + GARDEN.gapY),
    width: GARDEN.plotWidth,
    height: GARDEN.plotHeight,
  };
}
