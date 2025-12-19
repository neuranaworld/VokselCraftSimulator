export class AdminCommands {
  constructor({ world, inventory, player, logFn }){
    this.world = world;
    this.inventory = inventory;
    this.player = player;
    this.log = logFn ?? ((s)=>console.log(s));
  }

  help(){
    this.log('Komutlar: /help, /give <id> <n>, /tp <x> <y> <z>, /setblock <x> <y> <z> <id|air>, /pos, /clearsave');
    this.log('Item id örnekleri: grass dirt stone sand wood plank leaves brick obs glass table furnace stick coal charcoal iron_ingot diamond');
    this.log('Tool örnekleri: pickaxe axe shovel sword | stone_pickaxe stone_axe stone_shovel stone_sword | iron_pickaxe iron_axe iron_shovel iron_sword | diamond_pickaxe diamond_axe diamond_shovel diamond_sword');
  }

  run(line){
    const t = (line||'').trim();
    if (!t) return;
    if (!t.startsWith('/')){ this.log('Komut "/" ile başlamalı.'); return; }
    const parts = t.split(/\s+/);
    const cmd = parts[0].slice(1).toLowerCase();

    try {
      if (cmd==='help') return this.help();
      if (cmd==='pos'){ return this.log(`Pos: ${this.player.pos.x.toFixed(2)} ${this.player.pos.y.toFixed(2)} ${this.player.pos.z.toFixed(2)}`); }

      if (cmd==='give'){
        const id = parts[1];
        const n = Math.max(1, Math.min(9999, parseInt(parts[2] ?? '1', 10)));
        if (!id) return this.log('Kullanım: /give <id> <n>');
        const ok = this.inventory.tryAdd(id, n);
        return this.log(ok ? `Verildi: ${id} x${n}` : 'Envanter dolu.');
      }

      if (cmd==='tp'){
        const x=parseFloat(parts[1]), y=parseFloat(parts[2]), z=parseFloat(parts[3]);
        if ([x,y,z].some(v=>Number.isNaN(v))) return this.log('Kullanım: /tp <x> <y> <z>');
        this.player.pos.set(x,y,z);
        this.player.vel.set(0,0,0);
        this.player.updateCamera();
        return this.log(`TP: ${x} ${y} ${z}`);
      }

      if (cmd==='setblock'){
        const x=parseInt(parts[1],10), y=parseInt(parts[2],10), z=parseInt(parts[3],10);
        const id=parts[4];
        if ([x,y,z].some(v=>Number.isNaN(v)) || !id) return this.log('Kullanım: /setblock <x> <y> <z> <id|air>');
        this.world.setBlock(x,y,z, id==='air' ? null : id);
        this.world.rebuild();
        return this.log(`SetBlock: ${x} ${y} ${z} = ${id}`);
      }

      this.log('Bilinmeyen komut. /help yaz.');
    } catch (e){
      this.log('Hata: ' + (e?.message ?? e));
    }
  }
}
