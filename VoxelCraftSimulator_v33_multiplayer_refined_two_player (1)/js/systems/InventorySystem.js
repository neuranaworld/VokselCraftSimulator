import { getItemDef, isTool, isPlaceable, stackLimit, defaultDurability } from './ItemDefinitions.js';

export class InventorySystem {
  constructor({ registry, iconURL }){
    this.registry = registry;
    this.iconURL = iconURL;

    // 0..8 hotbar, 9..35 inventory
    this.slots = Array.from({length:36}, ()=>({ id:null, count:0, dura:null }));
    this.craft = Array.from({length:9}, ()=>({ id:null, count:0, dura:null }));
    this.cursor = { id:null, count:0, dura:null };
    // Furnace (single UI/state for demo)
    this.furnace = {
      input:  { id:null, count:0, dura:null },
      fuel:   { id:null, count:0, dura:null },
      output: { id:null, count:0, dura:null },
      burn: 0,
      burnMax: 0,
      cook: 0
    };
    this.selected = 0;

    // starter blocks
    const starters = ['grass','dirt','stone','wood','plank','sand','brick','glass','obs'];
    for(let i=0;i<9;i++) this.setSlot(i, starters[i], i===3 ? 12 : 24);

    // materials
    this.setSlot(9,'wood',16);
    this.setSlot(10,'plank',24);
    this.setSlot(11,'stick',16);
    this.setSlot(12,'table',2);

    // tools
    this.setTool(13,'pickaxe');
    this.setTool(14,'axe');
    this.setTool(15,'shovel');
    this.setTool(16,'sword');
  }

  setSlot(i,id,count){
    this.slots[i].id=id;
    this.slots[i].count=count;
    this.slots[i].dura = isTool(id) ? defaultDurability(id) : null;
  }

  setTool(i,id){
    this.slots[i].id = id;
    this.slots[i].count = 1;
    this.slots[i].dura = defaultDurability(id);
  }

  isEmpty(s){ return !s.id || s.count<=0; }
  normalize(s){ if(!s.id || s.count<=0){ s.id=null; s.count=0; s.dura=null; } }

  getSelectedSlot(){ return this.slots[this.selected]; }

  getSelectedItem(){
    const s=this.getSelectedSlot();
    if (this.isEmpty(s)) return null;
    const def = getItemDef(s.id);
    const placeable = isPlaceable(s.id) && this.registry.has(def.placeAs);
    return { id:s.id, count:s.count, placeable, dura:s.dura, def };
  }

  consumeSelected(n){
    const s=this.getSelectedSlot();
    if (this.isEmpty(s)) return false;
    s.count -= n;
    this.normalize(s);
    return true;
  }

  tryAdd(id, amount){
    const limit = stackLimit(id);

    if (isTool(id)){
      for(let k=0;k<amount;k++){
        const empty = this.slots.find(s=>this.isEmpty(s));
        if (!empty) return false;
        empty.id=id; empty.count=1; empty.dura=defaultDurability(id);
      }
      return true;
    }

    let left=amount;
    for(const s of this.slots){
      if(left<=0) break;
      if(!this.isEmpty(s) && s.id===id && s.count<limit){
        const can = limit - s.count;
        const take = Math.min(can, left);
        s.count += take; left -= take;
      }
    }
    for(const s of this.slots){
      if(left<=0) break;
      if(this.isEmpty(s)){
        const take = Math.min(limit, left);
        s.id=id; s.count=take; s.dura=null;
        left -= take;
      }
    }
    return left===0;
  }

  swapOrMerge(slot){
    this.normalize(slot);
    const cur=this.cursor;

    const emptyCur = this.isEmpty(cur);
    const emptySlot = this.isEmpty(slot);

    if (emptyCur && !emptySlot){
      cur.id=slot.id; cur.count=slot.count; cur.dura=slot.dura;
      slot.id=null; slot.count=0; slot.dura=null;
      return;
    }
    if (!emptyCur){
      // merge if same and stackable
      const limit = stackLimit(cur.id);
      const canStack = !isTool(cur.id) && !isTool(slot.id);
      if (canStack && !emptySlot && slot.id===cur.id){
        const can=limit-slot.count;
        if (can>0){
          const mv=Math.min(can, cur.count);
          slot.count += mv;
          cur.count -= mv;
          this.normalize(cur);
          return;
        }
      }
      // swap
      const tmp={ id:slot.id, count:slot.count, dura:slot.dura };
      slot.id=cur.id; slot.count=cur.count; slot.dura=cur.dura;
      cur.id=tmp.id; cur.count=tmp.count; cur.dura=tmp.dura;
    }
  }



// Right-click helpers (Minecraft-style)
takeHalf(slot){
  this.normalize(slot);
  const cur = this.cursor;
  if (!this.isEmpty(cur) || this.isEmpty(slot)) return false;

  // Tools are non-stackable
  if (isTool(slot.id)){
    cur.id = slot.id; cur.count = 1; cur.dura = slot.dura;
    slot.count -= 1;
    this.normalize(slot);
    return true;
  }

  const take = Math.ceil((slot.count|0) / 2);
  cur.id = slot.id; cur.count = take; cur.dura = null;
  slot.count = (slot.count|0) - take;
  this.normalize(slot);
  return true;
}

placeOne(slot){
  this.normalize(slot);
  const cur = this.cursor;
  if (this.isEmpty(cur)) return false;

  // Tools: only place into empty slot (no stacking)
  if (isTool(cur.id)){
    if (this.isEmpty(slot)){
      slot.id = cur.id; slot.count = 1; slot.dura = cur.dura;
      cur.id = null; cur.count = 0; cur.dura = null;
      return true;
    }
    return false;
  }

  const limit = stackLimit(cur.id);
  if (this.isEmpty(slot)){
    slot.id = cur.id; slot.count = 1; slot.dura = null;
    cur.count -= 1;
    this.normalize(cur);
    return true;
  }

  if (!isTool(slot.id) && slot.id === cur.id && (slot.count|0) < limit){
    slot.count += 1;
    cur.count -= 1;
    this.normalize(cur);
    return true;
  }

  return false;
}
}
