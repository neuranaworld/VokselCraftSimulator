export class HUD {
  constructor({ inventory, registry, iconURL, equipment }){
    this.inv = inventory;
    this.registry = registry;
    this.iconURL = iconURL;
    this.equipment = equipment;

    this.elHotbar = document.getElementById('hotbar');
    this.elHearts = document.getElementById('hearts');
    this.elHunger = document.getElementById('hunger');
    this.elClock = document.getElementById('clock');

    this.hp = 20;
    this.food = 20;

    this.elHotbar.addEventListener('pointerdown', (e)=>{
      const slot = e.target.closest('[data-slot]');
      if (!slot) return;
      const i = parseInt(slot.dataset.slot, 10);
      if (Number.isFinite(i)){
        this.inv.selected = i;
        this.renderHotbar();
      }
    }, { passive:true });

    this.renderAll();
  }

  renderRow(container, fullCount, cls){
    container.innerHTML='';
    for(let i=0;i<10;i++){
      const el=document.createElement('div');
      el.className=cls+(i<fullCount?' full':'');
      container.appendChild(el);
    }
  }

  slotEl(i){
    const el=document.createElement('div');
    el.className='slot'+(i===this.inv.selected?' selected':'');
    el.dataset.slot=String(i);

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

  paintSlot(el, slot){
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

  renderHotbar(){
    this.elHotbar.innerHTML='';
    for(let i=0;i<9;i++){
      const el=this.slotEl(i);
      this.paintSlot(el, this.inv.slots[i]);
      this.elHotbar.appendChild(el);
    }
  }

setClock(text){
  if (!this.elClock) return;
  this.elClock.textContent = text || '';
}

  renderStatus(){
    this.renderRow(this.elHearts, Math.ceil(this.hp/2), 'heart');
    this.renderRow(this.elHunger, Math.ceil(this.food/2), 'meat');
  }

  renderAll(){
    this.renderStatus();
    this.renderHotbar();
  }
}
