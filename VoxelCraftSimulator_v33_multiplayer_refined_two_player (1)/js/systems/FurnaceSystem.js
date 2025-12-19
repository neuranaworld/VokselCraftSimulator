/**
 * Furnace / Smelting (per-furnace state, Minecraft-like)
 * - Uses smelting recipe pack (JSON) with embedded fallback.
 */
export class FurnaceSystem {
  constructor({ inventory, audio }){
    this.inv = inventory;
    this.audio = audio;

    this.nearbyKeys = [];
    this.activeKey = null;
    this.states = new Map();

    this.recipes = []; // {in,out,outCount,cookTime,name}
    this.packInfo = { name:'built-in', version:0 };
  }

  setRecipes(recipes, packInfo={name:'pack', version:1}){
    if (!Array.isArray(recipes) || recipes.length===0) return false;
    this.recipes = recipes
      .map(r => ({
        in: r.in, out: r.out, outCount: r.outCount ?? 1, cookTime: r.cookTime ?? 5, name: r.name ?? (r.in + '→' + r.out)
      }))
      .filter(r => !!r.in && !!r.out);
    this.packInfo = { name: packInfo?.name ?? 'pack', version: packInfo?.version ?? 1 };
    return true;
  }

  key(x,y,z){ return `${x},${y},${z}`; }

  emptyState(){
    return {
      input:  { id:null, count:0, dura:null },
      fuel:   { id:null, count:0, dura:null },
      output: { id:null, count:0, dura:null },
      burn: 0,
      burnMax: 0,
      cook: 0,
      cookMax: 0
    };
  }

  ensure(key){
    let s=this.states.get(key);
    if(!s){
      s=this.emptyState();
      this.states.set(key,s);
    }
    return s;
  }

  setNearbyKeys(keys, activeKey){
    this.nearbyKeys = Array.isArray(keys) ? keys : [];
    this.activeKey = activeKey ?? (this.nearbyKeys[0] ?? null);

    for (const [k,s] of this.states){
      const near = this.nearbyKeys.includes(k);
      const empty = (!s.input.id && !s.fuel.id && !s.output.id && (s.burn??0)<=0 && (s.cook??0)<=0);
      if (!near && empty) this.states.delete(k);
    }
  }

  activeState(){
    if (!this.activeKey) return null;
    return this.ensure(this.activeKey);
  }

  slots(){
    const s = this.activeState();
    return s ? { input:s.input, fuel:s.fuel, output:s.output } : null;
  }

  // Fuel burn seconds per item
  fuelTime(id){
    switch(id){
      case 'coal': return 28;
      case 'charcoal': return 26;
      case 'wood': return 12;
      case 'plank': return 10;
      case 'stick': return 5;
      default: return 0;
    }
  }

  recipe(inputId){
    if (!inputId) return null;
    for (const r of this.recipes){
      if (r.in === inputId) return r;
    }
    return null;
  }

  canOutput(outSlot, outId, outCount){
    if (!outSlot.id) return true;
    if (outSlot.id !== outId) return false;
    return (outSlot.count + outCount) <= 64;
  }

  _consumeFuelIfNeeded(s){
    if (s.burn > 0) return true;
    const fuelS = s.fuel;
    const t = this.fuelTime(fuelS?.id);
    if (t <= 0 || fuelS.count <= 0) return false;

    fuelS.count -= 1;
    if (fuelS.count <= 0){ fuelS.id=null; fuelS.count=0; fuelS.dura=null; }

    s.burn = t;
    s.burnMax = t;
    if (this.audio) this.audio.ui();
    return true;
  }

  update(dt){
    if (!this.nearbyKeys?.length) return;

    for (const key of this.nearbyKeys){
      const s = this.ensure(key);

      if (s.burn > 0){
        s.burn = Math.max(0, s.burn - dt);
      }

      const inS = s.input;
      const outS = s.output;
      const r = inS?.id ? this.recipe(inS.id) : null;

      const canCook = !!r && inS.count>0 && this.canOutput(outS, r.out, r.outCount);

      if (!canCook){
        s.cook = 0;
        s.cookMax = r?.cookTime ?? 0;
        continue;
      }

      s.cookMax = r.cookTime;

      if (!this._consumeFuelIfNeeded(s)){
        s.cook = 0;
        continue;
      }

      if (s.burn > 0){
        s.cook += dt;

        if (s.cook >= r.cookTime){
          inS.count -= 1;
          if (inS.count <= 0){ inS.id=null; inS.count=0; inS.dura=null; }

          if (!outS.id){
            outS.id = r.out; outS.count = r.outCount; outS.dura=null;
          } else {
            outS.count += r.outCount;
          }

          s.cook = 0;
          if (this.audio) this.audio.place();
        }
      } else {
        s.cook = 0;
      }
    }
  }

  status(){
    const near = (this.nearbyKeys?.length ?? 0) > 0;
    const s = this.activeState();
    const r = s?.input?.id ? this.recipe(s.input.id) : null;

    return {
      nearby: near,
      furnaces: this.nearbyKeys?.length ?? 0,
      activeKey: this.activeKey,
      recipe: r,
      burn: s?.burn ?? 0,
      burnMax: s?.burnMax ?? 0,
      cook: s?.cook ?? 0,
      cookMax: (r?.cookTime ?? s?.cookMax ?? 0),
      pack: this.packInfo
    };
  }
}
