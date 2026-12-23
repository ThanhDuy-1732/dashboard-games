// Every number that tunes how the voyage feels, in one place.

/** Days until the Wick goes out, and how long one day lasts in play. */
export const VOYAGE_DAYS = 80;
export const SECONDS_PER_DAY = 6;

/** Embers the Wick needs before it will burn again (seven are buried in the system). */
export const EMBERS_NEEDED = 5;

export const FLIGHT = {
  turnRate: 4.2,
  thrust: 95,
  brake: 110,
  drag: 0.06,
  thrustBurn: 5.5,
  brakeBurn: 3.5,
  landRange: 70,
  landSpeed: 190,
  edge: 4100,
};

export const SCAN = { range: 1250, wideRange: 2200, speed: 900, cost: 1 };

export const ROVER = {
  drive: 520,
  topSpeed: 230,
  gravity: 620,
  jet: 1120,
  driveBurn: 0.7,
  jetBurn: 5,
  scanRange: 1100,
  digSeconds: 1.3,
  reach: 70,
  handPump: 1.2,
};

export const OIL = { start: 100, tank: 100, launch: 5, burnedEmber: 60, vent: 7 };

/** Inside this distance the Wick's heat boils oil out of an unveiled ship. */
export const HEAT_LINE = 590;
/** How close the ship must be to hand the embers back to the Wick. */
export const RELIGHT_RANGE = 360;

export const SAVE_KEY = 'wickfall.voyage.v1';
