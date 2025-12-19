/**
 * Loot rules (very small demo ruleset).
 * Returns an array of drops: [{id, count}, ...]
 *
 * Notes:
 * - Minecraft-like: grass drops dirt (unless silk touch), we do that.
 * - Leaves sometimes drop sticks.
 */
export class LootSystem {
  constructor({ rng=Math.random } = {}){
    this.rng = rng;
  }

  getDrops(blockId){
    switch(blockId){
      case 'grass':  return [{ id:'dirt', count:1 }];
      case 'leaves': {
        const drops = [{ id:'leaves', count:1 }];
        if (this.rng() < 0.18) drops.push({ id:'stick', count:1 });
        if (this.rng() < 0.10) drops.push({ id:'apple', count:1 });
        return drops;
      }
      case 'coal_ore': return [{ id:'coal', count:1 }];
      case 'diamond_ore': return [{ id:'diamond', count:1 }];
      default:
        return [{ id:blockId, count:1 }];
    }
  }
}
