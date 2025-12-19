export class InventoryUI {
  constructor({ inventory, crafting, furnace, audio, iconURL, equipment }){
    this.inv = inventory;
    this.crafting = crafting;
    this.furnace = furnace;
    this.audio = audio;
    this.iconURL = iconURL;
    this.equipment = equipment;

    this.overlay = document.getElementById('invOverlay');
    this.invGrid = document.getElementById('invGrid');
    this.hotbarGrid = document.getElementById('hotbarGrid');
    this.craftGrid = document.getElementById('craftGrid');
    this.craftOut = document.getElementById('craftOut');
    this.recipeHint = document.getElementById('recipeHint');
    // Furnace UI
    this.furnacePanel = document.getElementById('furnacePanel');
    this.furnIn = document.getElementById('furnIn');
    this.furnFuel = document.getElementById('furnFuel');
    this.furnOut = document.getElementById('furnOut');
    this.burnBar = document.getElementById('burnBar');
    this.cookBar = document.getElementById('cookBar');
    this.furnHint = document.getElementById('furnHint');
    this.craftMode = document.getElementById('craftMode');
    // Recipe book
    this.recipeSearch = document.getElementById('recipeSearch');
    this.recipeList = document.getElementById('recipeList');
    // Smelt book
    this.smeltSearch = document.getElementById('smeltSearch');
    this.smeltList = document.getElementById('smeltList');
    this.smeltQuery = '';
    if (this.smeltSearch){
      this.smeltSearch.addEventListener('input', ()=>{ this.smeltQuery = (this.smeltSearch.value||'').toLowerCase(); this.render(); });
    }
    this.recipeQuery = '';
    if (this.recipeSearch){
      this.recipeSearch.addEventListener('input', ()=>{ this.recipeQuery = (this.recipeSearch.value||'').toLowerCase(); this.render(); });
    }

    
this.open = false;

// Disable default context menu inside inventory overlay (right-click support)
this.overlay.addEventListener('contextmenu', (e)=>{ e.preventDefault(); }, { passive:false });

// Drag distribution state (Minecraft-style: right-drag places 1 item per slot)
this._drag = { active:false, button:0, visited:new Set(), pid:null };

const resolveSlot = (kind, idx)=>{
  let slot = null;
  if (kind === 'inv') slot = this.inv.slots[idx];
  if (kind === 'craft') slot = this.inv.craft[idx];
  if (kind === 'furn'){
    const slots = this.furnace?.slots ? this.furnace.slots() : null;
    if (!slots) return null;
    if (idx===0) slot = slots.input;
    if (idx===1) slot = slots.fuel;
    if (idx===2) slot = slots.output;
  }
  return slot;
};

const applyClick = (kind, idx, button, isDrag=false)=>{
  if (kind === 'out'){
    if (button === 0){
      const ok = this.crafting.craftOnce();
      if (!ok) this.audio.err();
      this.render();
    }
    return;
  }

  const slot = resolveSlot(kind, idx);
  if (!slot) return;

  // Left click: existing swap/merge behavior
  if (button !== 2){
    this.audio.ui();
    this.inv.swapOrMerge(slot);
    this.render();
    return;
  }

  // Right click: half-pickup / place-one behavior
  this.audio.ui();
  const emptyCur = this.inv.isEmpty(this.inv.cursor);

  if (emptyCur){
    this.inv.takeHalf(slot);
    this.render();
    return;
  }

  const did = this.inv.placeOne(slot);
  if (!did && !isDrag){
    // fallback: if can't place 1 (different item etc.), behave like left click swap
    this.inv.swapOrMerge(slot);
  }
  this.render();
};

this.overlay.addEventListener('pointerdown', (e)=>{
  const target = e.target.closest('[data-kind]');
  if (!target) return;

  e.preventDefault();

  const kind = target.dataset.kind;
  const idx = parseInt(target.dataset.index ?? '-1', 10);
  const button = (typeof e.button === 'number') ? e.button : 0;

  applyClick(kind, idx, button, false);

  // Begin right-drag distribution if we have stack in cursor
  if (button === 2 && !this.inv.isEmpty(this.inv.cursor) && !this._drag.active){
    this._drag.active = true;
    this._drag.button = 2;
    this._drag.visited.clear();
    this._drag.visited.add(kind + ':' + idx);
    this._drag.pid = e.pointerId;
    try{ this.overlay.setPointerCapture(e.pointerId); }catch(_){}
  }
}, { passive:false });

this.overlay.addEventListener('pointermove', (e)=>{
  if (!this._drag.active) return;
  if (this._drag.button === 2 && (e.buttons & 2) === 0){
    this._drag.active = false;
    this._drag.pid = null;
    this._drag.visited.clear();
    return;
  }
  if (this.inv.isEmpty(this.inv.cursor)){
    this._drag.active = false;
    this._drag.pid = null;
    this._drag.visited.clear();
    return;
  }

  const el = document.elementFromPoint(e.clientX, e.clientY);
  const t = el && el.closest ? el.closest('[data-kind]') : null;
  if (!t) return;

  const kind = t.dataset.kind;
  const idx = parseInt(t.dataset.index ?? '-1', 10);
  if (kind === 'out') return;

  const key = kind + ':' + idx;
  if (this._drag.visited.has(key)) return;

  const slot = resolveSlot(kind, idx);
  if (!slot) return;

  this._drag.visited.add(key);
  const did = this.inv.placeOne(slot);
  if (did) this.render();
}, { passive:false });

const endDrag = (e)=>{
  if (!this._drag.active) return;
  if (this._drag.pid != null && e && e.pointerId != null && e.pointerId !== this._drag.pid) return;
  this._drag.active = false;
  this._drag.pid = null;
  this._drag.visited.clear();
  try{ this.overlay.releasePointerCapture(e.pointerId); }catch(_){}
};

this.overlay.addEventListener('pointerup', endDrag, { passive:false });
this.overlay.addEventListener('pointercancel', endDrag, { passive:false });
  }

  setOpen(v){
    this.open = v;
    this.overlay.style.display = v ? 'grid' : 'none';
    this.overlay.setAttribute('aria-hidden', v ? 'false' : 'true');
    if (v) this.render();
  }

totalCount(id){
  let n=0;
  for (const s of this.inv.slots){
    if (s?.id===id) n += (s.count|0);
  }
  if (this.inv.cursor?.id===id) n += (this.inv.cursor.count|0);
  return n;
}

_reqCounts(recipe){
  const req = new Map();
  if (recipe.special==='single_wood_anywhere'){
    req.set('wood', 1);
    return req;
  }
  if (recipe.shapeless){
    const ing = recipe.ingredients ?? recipe.ings ?? [];
    for (const it of ing){
      const id = (typeof it === 'string') ? it : it?.id;
      const c  = (typeof it === 'string') ? 1 : (it?.count ?? 1);
      if (!id) continue;
      req.set(id, (req.get(id) ?? 0) + (c|0));
    }
    return req;
  }
  const size = recipe.size;
  const pat = (recipe.pattern ?? []).join('');
  for (let i=0;i<pat.length;i++){
    const ch = pat[i];
    if (ch==='.') continue;
    const want = recipe.key?.[ch];
    if (!want) continue;
    req.set(want, (req.get(want) ?? 0) + 1);
  }
  return req;
}

canCraftRecipe(recipe){
  const req = this._reqCounts(recipe);
  for (const [id,c] of req){
    if (this.totalCount(id) < c) return false;
  }
  return true;
}

clearCraftGrid(){
  const size = (this.crafting.mode === '3x3') ? 3 : 2;
  const max = size*size;
  for(let i=0;i<max;i++){
    const s = this.inv.craft[i];
    if (s?.id && s.count>0){
      // return to inventory if possible
      this.inv.tryAdd(s.id, s.count);
      s.id=null; s.count=0; s.dura=null;
    }
  }
}

takeOneFromInventory(id){
  // cursor first?
  if (this.inv.cursor?.id===id && this.inv.cursor.count>0){
    this.inv.cursor.count -= 1;
    if (this.inv.cursor.count<=0){ this.inv.cursor.id=null; this.inv.cursor.count=0; this.inv.cursor.dura=null; }
    return true;
  }
  for (const s of this.inv.slots){
    if (s?.id===id && s.count>0){
      s.count -= 1;
      if (s.count<=0){ s.id=null; s.count=0; s.dura=null; }
      return true;
    }
  }
  return false;
}

autofillRecipe(recipe){
  // Only autofill for current grid size
  const gridSize = (this.crafting.mode === '3x3') ? 3 : 2;
  if (recipe.requiresTable && this.crafting.mode!=='3x3'){ this.audio.err(); return; }
  if (recipe.size > gridSize){ this.audio.err(); return; }

  if (!this.canCraftRecipe(recipe)){ this.audio.err(); return; }

  this.clearCraftGrid();

  // Fill at top-left offset (simple)
  if (recipe.special==='single_wood_anywhere'){
    if (!this.takeOneFromInventory('wood')){ this.audio.err(); return; }
    this.inv.craft[0].id='wood'; this.inv.craft[0].count=1;
    this.audio.ui(); this.render(); return;
  }

  if (recipe.shapeless){
    const ing = recipe.ingredients ?? recipe.ings ?? [];
    const list = [];
    for (const it of ing){
      const id = (typeof it === 'string') ? it : it?.id;
      const c  = (typeof it === 'string') ? 1 : (it?.count ?? 1);
      for (let k=0;k<(c|0);k++) list.push(id);
    }
    let idx=0;
    for (const id of list){
      while(idx < gridSize*gridSize && this.inv.craft[idx].id) idx++;
      if (idx >= gridSize*gridSize) break;
      if (!this.takeOneFromInventory(id)){ this.audio.err(); return; }
      this.inv.craft[idx].id=id; this.inv.craft[idx].count=1;
      idx++;
    }
    this.audio.ui(); this.render(); return;
  }

  const size = recipe.size;
  const patRows = recipe.pattern ?? [];
  for (let y=0;y<size;y++){
    const row = (patRows[y] ?? '').padEnd(size,'.');
    for (let x=0;x<size;x++){
      const ch = row[x];
      if (ch==='.' ) continue;
      const id = recipe.key?.[ch];
      if (!id) continue;
      if (!this.takeOneFromInventory(id)){ this.audio.err(); return; }
      const gi = y*gridSize + x; // top-left placement
      this.inv.craft[gi].id = id;
      this.inv.craft[gi].count = 1;
    }
  }

  this.audio.ui();
  this.render();
}

canSmeltRecipe(r){
  const slots = this.furnace?.slots ? this.furnace.slots() : null;
  if (!slots) return false;
  if (this.totalCount(r.in) < 1) return false;
  // output space check
  if (!slots.output.id) return true;
  if (slots.output.id !== r.out) return false;
  return (slots.output.count + (r.outCount ?? 1)) <= 64;
}

clearFurnaceInput(){
  const slots = this.furnace?.slots ? this.furnace.slots() : null;
  if (!slots) return;
  const s = slots.input;
  if (s?.id && s.count>0){
    this.inv.tryAdd(s.id, s.count);
    s.id=null; s.count=0; s.dura=null;
  }
}

tryAutofillFuel(){
  const slots = this.furnace?.slots ? this.furnace.slots() : null;
  if (!slots) return false;
  const fuel = slots.fuel;
  if (fuel.id) return true;
  const prefs = ['coal','charcoal','wood','plank','stick'];
  for (const id of prefs){
    if (this.totalCount(id) >= 1){
      if (!this.takeOneFromInventory(id)) continue;
      fuel.id=id; fuel.count=1; fuel.dura=null;
      return true;
    }
  }
  return false;
}

autofillSmelt(r){
  const st = this.furnace?.status ? this.furnace.status() : { nearby:false };
  if (!st.nearby){ this.audio.err(); return; }
  if (!this.canSmeltRecipe(r)){ this.audio.err(); return; }

  this.clearFurnaceInput();

  // put 1 input
  const slots = this.furnace.slots();
  if (!this.takeOneFromInventory(r.in)){ this.audio.err(); return; }
  slots.input.id = r.in;
  slots.input.count = 1;
  slots.input.dura = null;

  // try fuel
  this.tryAutofillFuel();

  this.audio.ui();
  this.render();
}


  makeSlot(cls, kind, idx){
    const el=document.createElement('div');
    el.className=cls;
    el.dataset.kind=kind;
    el.dataset.index=String(idx);

    const icon=document.createElement('div');
    icon.className='itemIcon';

    const count=document.createElement('div');
    count.className='count';

    const dura=document.createElement('div');
    dura.className='dura';
    const bar=document.createElement('div');
    dura.appendChild(bar);

    el.appendChild(icon);
    el.appendChild(count);
    el.appendChild(dura);
    return el;
  }

  paint(el, slot){
    const icon=el.querySelector('.itemIcon');
    const count=el.querySelector('.count');
    const dura=el.querySelector('.dura');
    const bar=dura.firstElementChild;

    if (!slot.id){
      icon.style.backgroundImage='';
      icon.style.background='linear-gradient(180deg, rgba(255,255,255,.08), rgba(0,0,0,.18))';
      count.textContent='';
      dura.style.display='none';
      return;
    }

    icon.style.backgroundImage = `url(${this.iconURL[slot.id] ?? ''})`;
    count.textContent = slot.count>1 ? String(slot.count) : '';

    const d = this.equipment?.getToolDurability(slot);
    if (d){
      dura.style.display='block';
      bar.style.width = `${Math.max(0, Math.min(1, d.cur/d.max))*100}%`;
    } else {
      dura.style.display='none';
    }
  }

  render(){
    const size = (this.crafting.mode === '3x3') ? 3 : 2;
    const max = size*size;

    // craft grid
    this.craftGrid.innerHTML='';
    this.craftGrid.style.gridTemplateColumns = `repeat(${size}, 48px)`;
    for(let i=0;i<max;i++){
      const el=this.makeSlot('craftSlot','craft',i);
      this.paint(el, this.inv.craft[i]);
      this.craftGrid.appendChild(el);
    }

    // Hide unused craft slots (keep data for later)
    // out
    const out=this.crafting.getOutput();
    this.craftOut.innerHTML='';
    const outEl=this.makeSlot('outSlot','out',0);
    this.paint(outEl, out ? {id:out.id,count:out.count} : {id:null,count:0});
    this.craftOut.appendChild(outEl);

    const pack = this.crafting.packInfo?.name ? ` • ${this.crafting.packInfo.name}` : '';
    const modeText = ((this.crafting.mode === '3x3') ? 'Craft Table (3x3)' : 'Envanter (2x2)') + pack;
    if (this.craftMode) this.craftMode.textContent = modeText;

    // Furnace panel
    if (this.furnacePanel){
      const st = this.furnace?.status ? this.furnace.status() : { nearby:false };
      this.furnacePanel.style.display = st.nearby ? 'block' : 'none';
      if (st.nearby){
        // slots
        if (this.furnIn){ this.furnIn.innerHTML=''; const el=this.makeSlot('invSlot','furn',0); const slots = this.furnace.slots(); this.paint(el, slots?.input ?? {id:null,count:0}); this.furnIn.appendChild(el);} 
        if (this.furnFuel){ this.furnFuel.innerHTML=''; const el=this.makeSlot('invSlot','furn',1); const slots = this.furnace.slots(); this.paint(el, slots?.fuel ?? {id:null,count:0}); this.furnFuel.appendChild(el);} 
        if (this.furnOut){ this.furnOut.innerHTML=''; const el=this.makeSlot('invSlot','furn',2); const slots = this.furnace.slots(); this.paint(el, slots?.output ?? {id:null,count:0}); this.furnOut.appendChild(el);} 
        // bars
        if (this.burnBar){
          const p = st.burnMax>0 ? (st.burn/st.burnMax) : 0;
          this.burnBar.style.width = `${Math.max(0,Math.min(1,p))*100}%`;
        }
        if (this.cookBar){
          const p = st.cookMax>0 ? (st.cook/st.cookMax) : 0;
          this.cookBar.style.width = `${Math.max(0,Math.min(1,p))*100}%`;
        }
        if (this.furnHint){
          const r = st.recipe;
          const where = st.activeKey ? ` • (${st.activeKey})` : '';
          const multi = (st.furnaces>1) ? ` • Yakındaki fırın: ${st.furnaces}` : '';
          this.furnHint.textContent = (r ? `Smelt: ${r.name} → ${r.outId}` : 'Smelt: (input yok)') + multi + where;

// Smelt Book
if (this.smeltList){
  const q = (this.smeltQuery ?? '').trim();
  const recs = (this.furnace?.recipes ?? []);
  this.smeltList.innerHTML = '';
  for (const r of recs){
    const key = `${r.in} ${r.out} ${(r.name??'')}`.toLowerCase();
    if (q && !key.includes(q)) continue;

    const btn = document.createElement('div');
    btn.className = 'smeltBtn';
    const can = this.canSmeltRecipe(r);
    if (!can) btn.classList.add('disabled');

    const icoIn = document.createElement('div');
    icoIn.className = 'itemIcon';
    icoIn.style.backgroundImage = `url(${this.iconURL[r.in] ?? ''})`;

    const icoOut = document.createElement('div');
    icoOut.className = 'itemIcon';
    icoOut.style.backgroundImage = `url(${this.iconURL[r.out] ?? ''})`;

    const col = document.createElement('div');
    col.className = 'col';
    const t1 = document.createElement('div');
    t1.className = 'tiny';
    t1.textContent = r.name ?? `${r.in} → ${r.out}`;
    const t2 = document.createElement('div');
    t2.className = 'tiny';
    t2.style.opacity = '.7';
    t2.textContent = `${r.in} → ${r.out}`;
    col.appendChild(t1);
    col.appendChild(t2);

    btn.appendChild(icoIn);
    btn.appendChild(col);
    btn.appendChild(icoOut);

    if (can){
      btn.addEventListener('pointerdown', (e)=>{
        e.preventDefault();
        this.autofillSmelt(r);
      }, { passive:false });
    } else {
      btn.title = 'Eksik malzeme veya çıktı dolu';
    }

    this.smeltList.appendChild(btn);
  }
}

        }
      }
    }

// Recipe Book
if (this.recipeList){
  const q = (this.recipeQuery ?? '').trim();
  const gridSize = (this.crafting.mode === '3x3') ? 3 : 2;

  // Filter recipes that can appear in current station (2x2 or 3x3). (size 4 reserved for mod later)
  const list = (this.crafting.recipes ?? []).filter(r => {
    if (r.size === 4) return false;
    if (r.requiresTable && this.crafting.mode !== '3x3') return false;
    if (r.size > gridSize) return false;
    const outId = r.output?.id ?? '';
    const hint = (r.hint ?? '').toLowerCase();
    const key = (outId + ' ' + hint).toLowerCase();
    if (!q) return true;
    return key.includes(q);
  });

  // Build grid
  this.recipeList.innerHTML = '';
  for (const r of list.slice(0, 60)){
    const btn = document.createElement('div');
    btn.className = 'recipeBtn';
    const can = this.canCraftRecipe(r);

    if (!can) btn.classList.add('disabled');

    const icon = document.createElement('div');
    icon.className = 'itemIcon';
    const outId = r.output?.id ?? null;
    icon.style.backgroundImage = outId ? `url(${this.iconURL[outId] ?? ''})` : '';

    const label = document.createElement('div');
    label.className = 'tiny';
    label.textContent = outId ? outId : '???';

    btn.appendChild(icon);
    btn.appendChild(label);

    if (can){
      btn.addEventListener('pointerdown', (e)=>{
        e.preventDefault();
        this.autofillRecipe(r);
      }, { passive:false });
    } else {
      btn.title = 'Eksik malzeme';
    }

    this.recipeList.appendChild(btn);
  }
}

    this.recipeHint.textContent = out
      ? `Çıktı: ${out.id} x${out.count} (tıkla)` + (out.hint ? ` • ${out.hint}` : '')
      : 'Tarif yok';

    // inventory 9..35
    this.invGrid.innerHTML='';
    for(let i=9;i<36;i++){
      const el=this.makeSlot('invSlot','inv',i);
      this.paint(el, this.inv.slots[i]);
      this.invGrid.appendChild(el);
    }

    // hotbar
    this.hotbarGrid.innerHTML='';
    for(let i=0;i<9;i++){
      const el=this.makeSlot('invSlot','inv',i);
      if (i===this.inv.selected) el.classList.add('selected');
      this.paint(el, this.inv.slots[i]);
      this.hotbarGrid.appendChild(el);
    }
  }
}
