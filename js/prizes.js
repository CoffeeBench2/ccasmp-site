// What can be in the New Year crate. The same things our supply crates drop on the server (CrateDefaults), one fixed amount each.
// The place in the list is the prize's number: the site, this service and the server all use it. Only ever add at the end.
export const SPURS = 100, DRAWS = 4;
export const PRIZES = [
  // id, amount, name, tier
  ['create:andesite_alloy', 48, 'Andesite Alloy', 0], ['create:shaft', 48, 'Shafts', 0], ['create:cogwheel', 24, 'Cogwheels', 0],
  ['create:andesite_casing', 24, 'Andesite Casings', 0], ['minecraft:iron_ingot', 32, 'Iron Ingots', 0], ['minecraft:firework_rocket', 32, 'Firework Rockets', 0],
  ['create:precision_mechanism', 4, 'Precision Mechanisms', 1], ['create:electron_tube', 12, 'Electron Tubes', 1], ['create:brass_ingot', 48, 'Brass Ingots', 1],
  ['create:brass_casing', 24, 'Brass Casings', 1], ['create:large_cogwheel', 24, 'Large Cogwheels', 1],
  ['aeronautics:propeller_bearing', 2, 'Propeller Bearings', 2], ['aeronautics:smart_propeller', 2, 'Smart Propellers', 2], ['aeronautics:levitite', 24, 'Levitite', 2],
  ['aeronautics:white_envelope', 48, 'White Envelopes', 2], ['simulated:swivel_bearing', 3, 'Swivel Bearings', 2], ['simulated:honey_glue', 6, 'Honey Glue', 2],
  ['minecraft:elytra', 1, 'Elytra', 3], ['minecraft:totem_of_undying', 2, 'Totems of Undying', 3], ['minecraft:enchanted_golden_apple', 4, 'Enchanted Golden Apples', 3],
  ['minecraft:diamond_block', 8, 'Diamond Blocks', 3],
];
export const TIERS = [['Driftwood', 45], ['Brass', 32], ['Gilded', 19], ['Sky King', 4]];      // chance of each draw, in percent

/** Four different prizes. `below(n)` gives a whole number from 0 to n - 1. */
export function draw(below) {
  const out = [];
  while (out.length < DRAWS) {
    let r = below(100), tier = 0; while (r >= TIERS[tier][1]) r -= TIERS[tier++][1];
    const left = PRIZES.map((p, i) => i).filter(i => PRIZES[i][3] === tier && !out.includes(i));
    if (left.length) out.push(left[below(left.length)]);
  }
  return out;
}
