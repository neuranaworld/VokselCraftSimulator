import { getItemDef, isTool } from './ItemDefinitions.js';

const CAT = {
  STONE: new Set(['stone','obs','brick','coal_ore','iron_ore','diamond_ore']),
  WOOD:  new Set(['wood','plank','table']),
  DIRT:  new Set(['dirt','grass','sand']),
  LEAF:  new Set(['leaves'])
};

export class EquipmentSystem {
  constructor({ inventory }){
    this.inv = inventory;
  }

  getEquipped(){
    const s=this.inv.getSelectedSlot();
    if (!s.id || !isTool(s.id) || s.count!==1) return null;
    const def = getItemDef(s.id);
    return { slot:s, def };
  }

  _isCorrectTool(toolType, blockId){
    if (toolType==='pickaxe') return CAT.STONE.has(blockId);
    if (toolType==='axe')     return CAT.WOOD.has(blockId) || CAT.LEAF.has(blockId);
    if (toolType==='shovel')  return CAT.DIRT.has(blockId);
    if (toolType==='sword')   return CAT.LEAF.has(blockId); // for now (future mobs)
    return false;
  }

  getBreakMultiplier(blockId){
    const eq=this.getEquipped();
    if (!eq) return 1.0;

    const type = eq.def.toolType;
    const correct = this._isCorrectTool(type, blockId);

    // Minecraft-ish feel: correct tool => big boost
    let base = 1.0;
    if (type==='pickaxe') base = correct ? 2.4 : 1.2;
    else if (type==='axe')     base = correct ? 2.2 : 1.15;
    else if (type==='shovel')  base = correct ? 2.3 : 1.15;
    else if (type==='sword')   base = correct ? 1.7 : 1.10;

    // Tier scaling (so stone/iron/diamond tools feel meaningfully faster)
    const tier = eq.def.tier ?? 'wood';
    const t = (tier==='diamond') ? 1.8 : (tier==='iron') ? 1.55 : (tier==='stone') ? 1.25 : 1.0;
    return base * t;
  }

  // durability decreases; wrong tool consumes more durability
  damageTool({ blockId, amount=1 }){
    const eq=this.getEquipped();
    if(!eq) return;

    const type = eq.def.toolType;
    const correct = this._isCorrectTool(type, blockId);

    const dmg = correct ? amount : amount*2;
    eq.slot.dura = (eq.slot.dura ?? eq.def.durability ?? 60) - dmg;

    if (eq.slot.dura <= 0){
      // break tool
      eq.slot.id=null; eq.slot.count=0; eq.slot.dura=null;
    }
  }

  // For UI
  getToolDurability(slot){
    if (!slot?.id || !isTool(slot.id) || slot.count!==1) return null;
    const def = getItemDef(slot.id);
    const max = def?.durability ?? 1;
    const cur = slot.dura ?? max;
    return { cur, max };
  }
}
