// Verdant Acres — world.js
// The garden itself: plots, crops, growth, water, weeds, pests, the day cycle
// and the economy. Pure state and rules — no canvas, no DOM, no sound. Every
// action returns a small result object the UI turns into feedback.

import {
  CAN_CAPACITY, CROPS, ENERGY, GOAL_COINS, GARDEN, GROWTH, NIGHT,
  START_COINS, START_ENERGY, TOTAL_DAYS, cropById, inSeason, seasonForDay,
} from './config.js';
import { makeRng, pickFrom, rollChance } from './random.js';

export const PLOT_GRASS = 'grass';
export const PLOT_SOIL = 'soil';

export function newPlot() {
  return {
    kind: PLOT_GRASS,
    wet: false,
    crop: null,
    growth: 0,
    stage: 0,
    weed: false,
    pest: false,
    pestDays: 0,
  };
}

export function newWorld(seed = 20261201) {
  const plots = [];
  for (let i = 0; i < GARDEN.cols * GARDEN.rows; i += 1) plots.push(newPlot());
  const seeds = {};
  for (const crop of CROPS) seeds[crop.id] = 0;
  seeds.lettuce = 3;
  seeds.carrot = 2;
  const harvest = {};
  for (const crop of CROPS) harvest[crop.id] = 0;
  return {
    seed,
    rng: makeRng(seed),
    day: 1,
    coins: START_COINS,
    energy: START_ENERGY,
    water: CAN_CAPACITY,
    plots,
    seeds,
    harvest,
    sold: 0,
    earned: 0,
    planted: 0,
    harvested: 0,
    weedsPulled: 0,
    pestsNetted: 0,
    over: false,
    won: false,
    endless: false,
    lastMessage: 'Welcome to Verdant Acres! Till a plot, plant a seed, water it.',
    log: [],
  };
}

export function stageOf(plot) {
  if (!plot.crop) return 0;
  const crop = cropById(plot.crop);
  if (plot.growth >= crop.days) return 3;
  if (plot.growth >= Math.ceil(crop.days * 0.66)) return 2;
  if (plot.growth >= 1) return 1;
  return 0;
}

export function isRipe(plot) {
  return plot.crop !== null && stageOf(plot) === 3;
}

function spendEnergy(world) {
  if (world.energy < ENERGY.action) {
    world.lastMessage = 'Out of energy! End the day to rest and start fresh.';
    return false;
  }
  world.energy -= ENERGY.action;
  return true;
}

function note(world, text) {
  world.lastMessage = text;
  world.log.push(`Day ${world.day}: ${text}`);
  if (world.log.length > 40) world.log.shift();
}

/** The Hoe: turn grass into tilled soil, or pull a weed out of a plot. */
export function tillPlot(world, index) {
  const plot = world.plots[index];
  if (!plot) return { ok: false };
  if (plot.crop) {
    note(world, 'A crop is growing there — the hoe stays away from it.');
    return { ok: false, sound: 'error' };
  }
  if (plot.weed) {
    if (!spendEnergy(world)) return { ok: false, sound: 'error' };
    plot.weed = false;
    world.weedsPulled += 1;
    note(world, 'Weed pulled! That plot can breathe again.');
    return { ok: true, sound: 'till', effect: 'weed' };
  }
  if (plot.kind !== PLOT_GRASS) {
    note(world, 'Already tilled. Plant a seed here instead.');
    return { ok: false, sound: 'error' };
  }
  if (!spendEnergy(world)) return { ok: false, sound: 'error' };
  plot.kind = PLOT_SOIL;
  note(world, 'Fresh soil, ready for seeds.');
  return { ok: true, sound: 'till', effect: 'till' };
}

/** Seeds: plant the selected crop in tilled, empty soil. */
export function plantSeed(world, index, cropId) {
  const plot = world.plots[index];
  const crop = cropById(cropId);
  if (!plot || !crop) return { ok: false };
  if (world.seeds[cropId] <= 0) {
    note(world, `No ${crop.name} seeds left — buy more from the seed shop.`);
    return { ok: false, sound: 'error' };
  }
  if (plot.kind !== PLOT_SOIL || plot.crop) {
    note(world, 'Seeds need empty tilled soil. Hoe the grass first.');
    return { ok: false, sound: 'error' };
  }
  if (plot.weed) {
    note(world, 'A weed is in the way — hoe it out first.');
    return { ok: false, sound: 'error' };
  }
  if (!spendEnergy(world)) return { ok: false, sound: 'error' };
  world.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.stage = 0;
  plot.pest = false;
  plot.pestDays = 0;
  world.planted += 1;
  const seasonTip = inSeason(crop, world.day)
    ? `${crop.name} loves ${seasonForDay(world.day).name} — it will grow fast.`
    : `${crop.name} is out of season, so it will grow slowly.`;
  note(world, `Planted ${crop.name}. ${seasonTip}`);
  return { ok: true, sound: 'plant', effect: 'plant' };
}

/** The Watering Can: wet a tilled plot so its crop grows overnight. */
export function waterPlot(world, index) {
  const plot = world.plots[index];
  if (!plot) return { ok: false };
  if (world.water <= 0) {
    note(world, 'The can is empty! Click the pond to refill it.');
    return { ok: false, sound: 'error' };
  }
  if (plot.kind !== PLOT_SOIL) {
    note(world, 'Water belongs on tilled soil, not on the grass.');
    return { ok: false, sound: 'error' };
  }
  if (plot.wet) {
    note(world, 'Already wet — this plot is good for tonight.');
    return { ok: false, sound: 'error' };
  }
  if (!spendEnergy(world)) return { ok: false, sound: 'error' };
  world.water -= 1;
  plot.wet = true;
  note(world, plot.crop ? `Watered the ${cropById(plot.crop).name}. It will grow tonight.` : 'Watered the soil. Plant something in it!');
  return { ok: true, sound: 'water', effect: 'water' };
}

/** The Harvest Basket: pick a ripe crop and sell it at once. */
export function harvestPlot(world, index) {
  const plot = world.plots[index];
  if (!plot) return { ok: false };
  if (!plot.crop) {
    note(world, 'Nothing to harvest here yet.');
    return { ok: false, sound: 'error' };
  }
  if (!isRipe(plot)) {
    const crop = cropById(plot.crop);
    note(world, `${crop.name} is still ${['a seed', 'a sprout', 'growing'][stageOf(plot)]} — give it another day or two.`);
    return { ok: false, sound: 'error' };
  }
  if (!spendEnergy(world)) return { ok: false, sound: 'error' };
  const crop = cropById(plot.crop);
  const earned = crop.sell * crop.yield;
  world.coins += earned;
  world.earned += earned;
  world.sold += crop.yield;
  world.harvest[crop.id] += crop.yield;
  world.harvested += 1;
  plot.crop = null;
  plot.growth = 0;
  plot.stage = 0;
  plot.pest = false;
  plot.pestDays = 0;
  note(world, `Harvested ${crop.yield}× ${crop.name} and sold them for ${earned} coins!`);
  return { ok: true, sound: 'harvest', effect: 'harvest', coins: earned };
}

/** The Bug Net: shoo aphids off a crop before they eat it. */
export function netPlot(world, index) {
  const plot = world.plots[index];
  if (!plot) return { ok: false };
  if (!plot.pest) {
    note(world, 'No bugs here — the net is for aphids on crops.');
    return { ok: false, sound: 'error' };
  }
  if (!spendEnergy(world)) return { ok: false, sound: 'error' };
  plot.pest = false;
  plot.pestDays = 0;
  world.pestsNetted += 1;
  note(world, 'Aphids netted! The crop is safe.');
  return { ok: true, sound: 'net', effect: 'net' };
}

/** Buy one seed packet from the seed shop (left panel). */
export function buySeed(world, cropId) {
  const crop = cropById(cropId);
  if (!crop) return { ok: false };
  if (world.coins < crop.seed) {
    note(world, `Not enough coins for ${crop.name} seeds (${crop.seed} coins).`);
    return { ok: false, sound: 'error' };
  }
  world.coins -= crop.seed;
  world.seeds[cropId] += 1;
  note(world, `Bought a ${crop.name} seed packet for ${crop.seed} coins.`);
  return { ok: true, sound: 'coin' };
}

/** Refill the watering can at the pond. Costs 1 energy to haul the water. */
export function refillCan(world) {
  if (world.water >= CAN_CAPACITY) {
    note(world, 'The can is already full.');
    return { ok: false, sound: 'error' };
  }
  if (!spendEnergy(world)) return { ok: false, sound: 'error' };
  world.water = CAN_CAPACITY;
  note(world, 'Can refilled at the pond — cool, clear water.');
  return { ok: true, sound: 'refill' };
}

/** Grow every crop, dry the soil, and roll the night's weeds and pests. */
export function endDay(world) {
  if (world.over) return { ok: false };
  const rng = world.rng;
  let grew = 0;
  let withered = 0;
  for (const plot of world.plots) {
    if (plot.crop) {
      if (plot.pest) {
        plot.pestDays += 1;
        if (plot.pestDays >= NIGHT.pestEatDays) {
          const crop = cropById(plot.crop);
          note(world, `Aphids ate the ${crop.name}! Net them sooner next time.`);
          plot.crop = null;
          plot.growth = 0;
          plot.stage = 0;
          plot.pest = false;
          plot.pestDays = 0;
          withered += 1;
          continue;
        }
      }
      const seasonName = seasonForDay(world.day).name;
      if (seasonName === 'Winter') {
        // Winter: almost nothing grows, even watered.
        if (plot.wet && rollChance(rng, 0.25)) {
          plot.growth += 1;
          grew += 1;
        }
      } else if (plot.wet) {
        const crop = cropById(plot.crop);
        const step = inSeason(crop, world.day) ? GROWTH.wateredInSeason : GROWTH.watered;
        const before = stageOf(plot);
        plot.growth = Math.min(crop.days, plot.growth + (plot.weed ? Math.max(0, step - 1) : step));
        if (stageOf(plot) !== before) grew += 1;
      }
      plot.stage = stageOf(plot);
    }
    if (plot.kind === PLOT_SOIL && !plot.crop && rollChance(rng, NIGHT.weedChance)) {
      plot.weed = true;
    }
    if (plot.crop && !plot.pest && rollChance(rng, NIGHT.pestChance)) {
      plot.pest = true;
      plot.pestDays = 0;
    }
    plot.wet = false;
  }
  world.day += 1;
  world.energy = ENERGY.dayStart;
  world.water = CAN_CAPACITY;
  const season = seasonForDay(world.day);
  if (world.day > TOTAL_DAYS) {
    world.over = true;
    world.won = world.coins >= GOAL_COINS;
    if (world.won) note(world, `Harvest Festival! ${world.coins} coins — the village feasts!`);
    else note(world, `The season is over with ${world.coins} coins — short of the ${GOAL_COINS}-coin goal.`);
    return { ok: true, sound: world.won ? 'win' : 'day', grew, withered, over: true, won: world.won };
  }
  note(world, `Day ${world.day} — ${season.name}. ${grew} crop${grew === 1 ? '' : 's'} grew overnight${withered ? `, ${withered} eaten by aphids` : ''}.`);
  return { ok: true, sound: 'day', grew, withered };
}

/** Keep playing after a win, with no deadline. */
export function keepGardening(world) {
  world.over = false;
  world.endless = true;
  world.day = Math.min(world.day, TOTAL_DAYS);
  note(world, 'Endless gardening — plant whatever you like, no deadline.');
  return { ok: true };
}

export function goalProgress(world) {
  return Math.min(1, world.coins / GOAL_COINS);
}

export function totalHarvestValue(world) {
  return world.earned;
}

export function randomCropIdForSeason(rng, day) {
  const favoured = CROPS.filter((crop) => inSeason(crop, day));
  return pickFrom(rng, favoured.length > 0 ? favoured : CROPS).id;
}
