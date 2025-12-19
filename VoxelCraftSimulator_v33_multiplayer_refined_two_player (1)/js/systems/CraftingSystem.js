import { isTool } from './ItemDefinitions.js';

function fallbackRecipes(){
  return [
    // 2x2
    { size:2, special:'single_wood_anywhere', output:{id:'plank',count:4}, hint:'Odun → Tahta' },
    { size:2, pattern:['p.','p.'], key:{p:'plank'}, output:{id:'stick',count:4}, hint:'Tahta dikey → Çubuk' },
    { size:2, pattern:['pp','pp'], key:{p:'plank'}, output:{id:'table',count:1}, hint:'2x2 Tahta → Craft Masası' },

    // 3x3 (table)
    { size:3, requiresTable:true, pattern:['ppp','.s.','.s.'], key:{p:'plank', s:'stick'}, output:{id:'pickaxe',count:1}, hint:'Pickaxe (3x3)' },
    { size:3, requiresTable:true, pattern:['pp.','ps.','.s.'], key:{p:'plank', s:'stick'}, output:{id:'axe',count:1}, hint:'Axe (3x3)' },
    { size:3, requiresTable:true, pattern:['.p.','.s.','.s.'], key:{p:'plank', s:'stick'}, output:{id:'shovel',count:1}, hint:'Shovel (3x3)' },
    { size:3, requiresTable:true, pattern:['.p.','.p.','.s.'], key:{p:'plank', s:'stick'}, output:{id:'sword',count:1}, hint:'Sword (3x3)' },
  ];
}

function normalizePattern(pattern, size){
  const rows = Array.isArray(pattern) ? pattern.slice(0, size) : [];
  const out = [];
  for (let r=0;r<size;r++){
    const row = (rows[r] ?? '').padEnd(size, '.').slice(0, size);
    out.push(row);
  }
  return out;
}

function mirrorPatternH(pattern){
  // horizontal mirror
  return pattern.map(row => row.split('').reverse().join(''));
}

export class CraftingSystem {
  constructor({ inventory }){
    this.inv = inventory;
    this.mode = '2x2'; // '2x2' or '3x3'
    this.recipes = fallbackRecipes();
    this.packInfo = { name:'built-in', version:0 };
  }

  setMode(mode){
    this.mode = (mode === '3x3') ? '3x3' : '2x2';
  }

  setRecipes(recipes, packInfo={name:'pack', version:1}){
    if (!Array.isArray(recipes) || recipes.length===0) return false;
    this.recipes = recipes.filter(r => (r?.size===2 || r?.size===3 || r?.size===4) && r?.output?.id);
    this.packInfo = { name: packInfo?.name ?? 'pack', version: packInfo?.version ?? 1 };
    return true;
  }

  _gridSize(){
    return this.mode === '3x3' ? 3 : 2;
  }

  _cell(i){
    return this.inv.craft[i] ?? { id:null, count:0, dura:null };
  }

  _cellsInGrid(gridSize){
    const max = gridSize*gridSize;
    const cells = [];
    for(let i=0;i<max;i++) cells.push(this._cell(i));
    return cells;
  }

  _countNonEmptyInGrid(gridSize){
    let n=0;
    const max = gridSize*gridSize;
    for(let i=0;i<max;i++){
      const s=this._cell(i);
      if (s?.id && s.count>0) n++;
    }
    return n;
  }

  _matchSpecialSingleWood(gridSize){
    if (this._countNonEmptyInGrid(gridSize)!==1) return false;
    const max = gridSize*gridSize;
    for(let i=0;i<max;i++){
      const s=this._cell(i);
      if (s.id==='wood' && s.count>=1) return true;
    }
    return false;
  }

  _matchShapeless(r, gridSize){
    // r.ingredients: [{id,count}] or array of ids (count=1)
    const want = new Map();
    const ing = r.ingredients ?? r.ings ?? [];
    if (!Array.isArray(ing) || ing.length===0) return false;

    for (const it of ing){
      const id = typeof it === 'string' ? it : it?.id;
      const c  = typeof it === 'string' ? 1 : (it?.count ?? 1);
      if (!id) return false;
      want.set(id, (want.get(id) ?? 0) + (c|0));
    }

    // count what's in grid
    const have = new Map();
    const max = gridSize*gridSize;
    for(let i=0;i<max;i++){
      const s=this._cell(i);
      if (!s.id) continue;
      have.set(s.id, (have.get(s.id) ?? 0) + (s.count|0>=1 ? 1 : 0)); // one unit per slot for crafting input
      // NOTE: for simplicity, we consume 1 per slot unit; counts >1 still represent stack, but crafting uses 1.
    }

    // Must match exactly (no extra items)
    if (have.size !== want.size) return false;
    for (const [id,c] of want){
      if ((have.get(id) ?? 0) !== c) return false;
    }
    return true;
  }

  _matchPatternAt(r, gridSize, offX, offY, pattern){
    const size = r.size;
    const pat = normalizePattern(pattern, size);

    // Iterate full grid, require empties outside the pattern footprint to be empty
    for(let gy=0; gy<gridSize; gy++){
      for(let gx=0; gx<gridSize; gx++){
        const inFoot = (gx>=offX && gx<offX+size && gy>=offY && gy<offY+size);
        const idx = gy*gridSize + gx;
        const s = this._cell(idx);

        if (!inFoot){
          if (s.id) return false;
          continue;
        }

        const px = gx - offX;
        const py = gy - offY;
        const ch = pat[py][px];

        if (ch === '.'){
          if (s.id) return false;
        } else {
          const want = r.key?.[ch];
          if (!want) return false;
          if (!s.id || s.id!==want || s.count<1) return false;
        }
      }
    }
    return true;
  }

  _match(r){
    const gridSize = this._gridSize();

    // Table requirement:
    if (r.requiresTable && this.mode !== '3x3') return false;

    // Allow size 2 recipes on 3x3 (Minecraft-like).
    if (r.size === 2 && gridSize === 2){
      // ok
    } else if (r.size === 2 && gridSize === 3){
      // ok (offset matching)
    } else if (r.size === 3 && gridSize === 3){
      // ok
    } else {
      // (size 4 reserved for "mod" later)
      return false;
    }

    // Special
    if (r.special === 'single_wood_anywhere'){
      return this._matchSpecialSingleWood(gridSize);
    }

    // Shapeless
    if (r.shapeless){
      return this._matchShapeless(r, gridSize);
    }

    // Patterned
    const pattern = r.pattern ?? [];
    const mirror = !!r.mirror; // if true, allow mirrored matching
    const patternsToTry = [pattern];
    if (mirror) patternsToTry.push(mirrorPatternH(normalizePattern(pattern, r.size)));

    const maxOff = gridSize - r.size;
    for (const pat of patternsToTry){
      for (let oy=0; oy<=maxOff; oy++){
        for (let ox=0; ox<=maxOff; ox++){
          if (this._matchPatternAt(r, gridSize, ox, oy, pat)) return true;
        }
      }
    }
    return false;
  }

  getOutput(){
    for(const r of this.recipes){
      if (this._match(r)) return { ...r.output, hint: r.hint };
    }
    return null;
  }

  _consumeSpecialSingleWood(gridSize){
    // consume 1 wood from anywhere in grid
    const max = gridSize*gridSize;
    for(let i=0;i<max;i++){
      const s=this._cell(i);
      if (s.id==='wood' && s.count>0){
        s.count -= 1;
        if (s.count<=0){ s.id=null; s.count=0; s.dura=null; }
        this.inv.craft[i]=s;
        return true;
      }
    }
    return false;
  }

  _consumeShapeless(r, gridSize){
    // Consume 1 from slots for each ingredient (simple)
    const ing = r.ingredients ?? r.ings ?? [];
    const want = [];
    for (const it of ing){
      const id = typeof it === 'string' ? it : it?.id;
      const c  = typeof it === 'string' ? 1 : (it?.count ?? 1);
      for (let k=0;k<(c|0);k++) want.push(id);
    }

    const max = gridSize*gridSize;
    for (const id of want){
      let done=false;
      for (let i=0;i<max;i++){
        const s=this._cell(i);
        if (s.id===id && s.count>0){
          s.count -= 1;
          if (s.count<=0){ s.id=null; s.count=0; s.dura=null; }
          this.inv.craft[i]=s;
          done=true;
          break;
        }
      }
      if (!done) return false;
    }
    return true;
  }

  _consumePatterned(r, gridSize){
    const pattern = r.pattern ?? [];
    const mirror = !!r.mirror;
    const patternsToTry = [pattern];
    if (mirror) patternsToTry.push(mirrorPatternH(normalizePattern(pattern, r.size)));

    const maxOff = gridSize - r.size;
    for (const pat of patternsToTry){
      for (let oy=0; oy<=maxOff; oy++){
        for (let ox=0; ox<=maxOff; ox++){
          if (!this._matchPatternAt(r, gridSize, ox, oy, pat)) continue;

          const norm = normalizePattern(pat, r.size);
          for (let py=0; py<r.size; py++){
            for (let px=0; px<r.size; px++){
              const ch = norm[py][px];
              if (ch === '.') continue;
              const gx = ox + px;
              const gy = oy + py;
              const idx = gy*gridSize + gx;
              const s = this._cell(idx);
              s.count -= 1;
              if (s.count<=0){ s.id=null; s.count=0; s.dura=null; }
              this.inv.craft[idx]=s;
            }
          }
          return true;
        }
      }
    }
    return false;
  }

  _consumeFor(out){
    let rmatch=null;
    for(const r of this.recipes){
      if (r.output.id===out.id && r.output.count===out.count && this._match(r)){ rmatch=r; break; }
    }
    if(!rmatch) return false;

    const gridSize = this._gridSize();

    if (rmatch.special==='single_wood_anywhere'){
      return this._consumeSpecialSingleWood(gridSize);
    }
    if (rmatch.shapeless){
      return this._consumeShapeless(rmatch, gridSize);
    }
    return this._consumePatterned(rmatch, gridSize);
  }

  craftOnce(){
    const out=this.getOutput();
    if(!out) return false;

    const cur=this.inv.cursor;
    const tool = isTool(out.id);

    if (!tool){
      const okCursor = (!cur.id) || (cur.id===out.id && cur.count+out.count<=64);
      if (okCursor){
        if(!this._consumeFor(out)) return false;
        if(!cur.id){ cur.id=out.id; cur.count=out.count; cur.dura=null; }
        else cur.count += out.count;
        return true;
      }
    }

    if(!this._consumeFor(out)) return false;
    if (tool) this.inv.tryAdd(out.id, 1);
    else this.inv.tryAdd(out.id, out.count);
    return true;
  }
}
