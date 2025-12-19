import * as THREE from 'three';

import { createTexturePack } from '../textures/TextureFactory.js';
import { createCrackTextures } from '../textures/CrackTextures.js';
import { createBlockRegistry } from '../blocks/BlockRegistry.js';
import { World } from '../world/World.js';
import { Player } from '../player/Player.js';
import { PlayerInteraction } from '../player/Interaction.js';

import { InventorySystem } from '../systems/InventorySystem.js';
import { CraftingSystem } from '../systems/CraftingSystem.js';
import { EquipmentSystem } from '../systems/EquipmentSystem.js';
import { LootSystem } from '../systems/LootSystem.js';
import { AdminCommands } from '../systems/AdminCommands.js';
import { AudioSystem } from '../systems/AudioSystem.js';
import { TimeOfDay } from '../systems/TimeOfDay.js';
import { RecipePackLoader } from '../systems/RecipePackLoader.js';
import { FurnaceSystem } from '../systems/FurnaceSystem.js';
import { SmeltingPackLoader } from '../systems/SmeltingPackLoader.js';
import { DefaultSmeltingPack } from '../data/DefaultSmeltingPack.js';
import { DefaultRecipePack } from '../data/DefaultRecipePack.js';

import { HUD } from '../ui/HUD.js';
import { StatsSystem } from '../systems/StatsSystem.js';
import { ITEMS } from '../systems/ItemDefinitions.js';
import { InventoryUI } from '../ui/InventoryUI.js';
import { MobileControls } from '../ui/MobileControls.js';
import { ConsoleUI } from '../ui/ConsoleUI.js';

import { AnimationManager } from '../anim/AnimationManager.js';

export class App {
  constructor({ mount }){
    this.mount = mount;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x78b0ff);
    this.scene.fog = new THREE.Fog(0x78b0ff, 8, 140);

    this.camera = new THREE.PerspectiveCamera(75, innerWidth/innerHeight, 0.1, 600);

    this.renderer = new THREE.WebGLRenderer({ antialias:false });
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.mount.appendChild(this.renderer.domElement);

    this.amb = new THREE.AmbientLight(0xffffff, .7);
    this.scene.add(this.amb);
    this.sun = new THREE.DirectionalLight(0xffffff, .9);
    this.sun.position.set(40,80,20);
    this.scene.add(this.sun);

    // Time + skylight probe
    this.time = new TimeOfDay({ start: 0, dayLengthSeconds: 900 });
    this._skyRay = new THREE.Raycaster();
    this._skyCovered = false;

    // Packs
    this.textures = createTexturePack();
    this.cracks = createCrackTextures();
    this.registry = createBlockRegistry(this.textures);

    // Systems
    this.audio = new AudioSystem();
    this.inventory = new InventorySystem({ registry: this.registry, iconURL: this.textures.iconURL });
    this.crafting = new CraftingSystem({ inventory: this.inventory });
    this.equipment = new EquipmentSystem({ inventory: this.inventory });
    this.furnace = new FurnaceSystem({ inventory: this.inventory, audio: this.audio });
    this.loot = new LootSystem();
    this.anim = new AnimationManager();

    // World / player
    this.world = new World({ scene: this.scene, registry: this.registry, seed: 1 });
    this.player = new Player({ camera: this.camera, onLandImpact: (impact)=>{
      // impact is |vy| at landing
      const dmg = Math.max(0, Math.floor((impact - 9) * 1.2));
      if (dmg>0) this.stats.damage(dmg);
    }});

    // Interaction
    this.interaction = new PlayerInteraction({
      camera: this.camera,
      world: this.world,
      registry: this.registry,
      inventory: this.inventory,
      equipment: this.equipment,
      loot: this.loot,
      audio: this.audio,
      crackMaterials: this.cracks.materials
    });

    // Input state
    this.input = {
      moveX: 0,
      moveY: 0,
      lookDX: 0,
      lookDY: 0,
      wantJump: false,
      wantPlace: false,
      breakHeld: false,
      wantEat: false
    };

    // Stats
    this.stats = new StatsSystem();

    // UI
    this.hud = new HUD({ inventory: this.inventory, registry: this.registry, iconURL: this.textures.iconURL, equipment: this.equipment });
    this.invUI = new InventoryUI({ inventory: this.inventory, crafting: this.crafting, furnace: this.furnace, audio: this.audio, iconURL: this.textures.iconURL, equipment: this.equipment });

    this.admin = new AdminCommands({
      world: this.world,
      inventory: this.inventory,
      player: this.player,
      logFn: (s)=>console.log(s)
    });
    this.consoleUI = new ConsoleUI({ admin: this.admin, audio: this.audio });

    this.mobile = new MobileControls({ input: this.input, audio: this.audio });

    // Wire buttons
    document.getElementById('btnInv').addEventListener('click', ()=>{
      this.audio.ui();
      this.invUI.setOpen(!this.invUI.open);
    });
    document.getElementById('btnCmd').addEventListener('click', ()=>{
      this.audio.ui();
      this.consoleUI.setOpen(!this.consoleUI.open);
    });

    addEventListener('resize', ()=>this.resize());
  }

  resize(){
    this.camera.aspect = innerWidth/innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
  }
  async start(){
    // Desktop hotkeys (minimal)
    window.addEventListener('keydown', (e)=>{
      // don't eat while typing in inputs
      const ae = document.activeElement;
      const tag = (ae && ae.tagName) ? ae.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea') return;
      if (e.code==='KeyE') this.input.wantEat = true;
    });
    let last = performance.now();
    let streamTick = 0;
    let saveTick = 0;
    let lightTick = 0;
    let craftTick = 0;

// Apply embedded packs (works on file:// too)
try{
  if (DefaultRecipePack?.recipes?.length){
    this.crafting.setRecipes(DefaultRecipePack.recipes, { name: DefaultRecipePack.packName ?? 'default', version: DefaultRecipePack.version ?? 1 });
  }
}catch{}
try{
  if (DefaultSmeltingPack?.recipes?.length){
    this.furnace.setRecipes(DefaultSmeltingPack.recipes, { name: DefaultSmeltingPack.packName ?? 'default_smelting', version: DefaultSmeltingPack.version ?? 1 });
  }
}catch{}

// Try loading JSON packs (best effort; may fail on file://)
try{
  const loader = new RecipePackLoader({ baseUrl: 'data/recipes' });
  const pack = await loader.load();
  if (pack?.recipes?.length){
    this.crafting.setRecipes(pack.recipes, { name: pack.packName ?? 'pack', version: pack.version ?? 1 });
    console.log('[recipes] loaded:', pack.packName, pack.version, pack.recipes.length);
  }
}catch(e){
  console.warn('[recipes] pack load failed (maybe file://). Using embedded pack.', e);
}

try{
  const sLoader = new SmeltingPackLoader({ baseUrl: 'data/smelting' });
  const sp = await sLoader.load();
  if (sp?.recipes?.length){
    this.furnace.setRecipes(sp.recipes, { name: sp.packName ?? 'smelt', version: sp.version ?? 1 });
    console.log('[smelting] loaded:', sp.packName, sp.version, sp.recipes.length);
  }
}catch(e){
  console.warn('[smelting] pack load failed (maybe file://). Using embedded smelting pack.', e);
}


    const frame = (now)=>{
      const dt = Math.min((now-last)/1000, 0.05);
      last = now;

      // Time of day
      this.time.update(dt);
      this.furnace.update(dt);

      // Chunk streaming: ~5 times/sec
      streamTick += dt;
      if (streamTick >= 0.20){
        streamTick = 0;
        this.world.ensureAround(this.player);
      }

      // Save throttle: flush queued chunk saves every ~2 seconds
      saveTick += dt;
      if (saveTick >= 2.0){
        saveTick = 0;
        this.world.flushSaves();
      }

// Skylight probe + lighting update (throttled)
lightTick += dt;
if (lightTick >= 0.25){
  lightTick = 0;
  const origin = this.player.pos.clone();
  origin.y += 1.6;
  this._skyRay.set(origin, new THREE.Vector3(0,1,0));
  this._skyRay.far = 80;
  const hits = this._skyRay.intersectObjects(this.world.getTargets(), true);
  this._skyCovered = hits.length > 0;
}

// Apply sky + fog colors and light intensities
const day = this.time.daylight();
const skyAccess = this._skyCovered ? 0 : 1;
const c = this.time.colors();

// If underground, darken fog/sky a bit for "cave" feel
const caveMix = 1 - (0.35 + 0.65*skyAccess); // 0 when skyAccess=1, ~0.65 when 0
const cave = { r:0.02, g:0.02, b:0.03 };

const skyR = c.sky.r*(1-caveMix) + cave.r*caveMix;
const skyG = c.sky.g*(1-caveMix) + cave.g*caveMix;
const skyB = c.sky.b*(1-caveMix) + cave.b*caveMix;

const fogR = c.fog.r*(1-caveMix) + cave.r*caveMix;
const fogG = c.fog.g*(1-caveMix) + cave.g*caveMix;
const fogB = c.fog.b*(1-caveMix) + cave.b*caveMix;

this.scene.background.setRGB(skyR, skyG, skyB);
this.scene.fog.color.setRGB(fogR, fogG, fogB);

// Light intensities (Minecraft-ish)
const ambI = (0.18 + 0.62*day) * (0.55 + 0.45*skyAccess);
const sunI = (0.02 + 0.98*day) * skyAccess;

this.amb.intensity = ambI;
this.sun.intensity = sunI;

// Sun position follows time
const tn = (this.time.time % 24000) / 24000;
const ang = tn * Math.PI * 2;
this.sun.position.set(Math.cos(ang)*60, Math.sin(ang)*80 + 30, Math.sin(ang+1.7)*60);

// HUD clock
this.hud.setClock(this.time.clockText() + (skyAccess ? '' : ' • mağara'));

      // look
      if (this.input.lookDX || this.input.lookDY){
        this.player.look(this.input.lookDX, this.input.lookDY);
        this.input.lookDX = 0; this.input.lookDY = 0;
      }

      // jump
      if (this.input.wantJump){
        this.player.jump();
        this.input.wantJump = false;
      }

      // move + gravity
      this.player.move(this.input.moveX, this.input.moveY, dt, this.world);
      this.player.applyGravity(dt, this.world);

      // break/place
      this.interaction.update({ player: this.player, input: this.input, dt });

// Crafting/Furnace proximity (throttled)
      craftTick += dt;
      if (craftTick >= 0.25){
        craftTick = 0;
        const p = this.player.pos;
        let nearTable = false;

        const r = 5;
        const px = Math.floor(p.x), py = Math.floor(p.y), pz = Math.floor(p.z);

        // Track furnaces near player
        const furnaceKeys = [];
        let bestKey = null;
        let bestD2 = 1e9;

        for(let dx=-r; dx<=r; dx++){
          for(let dy=-2; dy<=2; dy++){
            for(let dz=-r; dz<=r; dz++){
              const x = px+dx, y = py+dy, z = pz+dz;
              const id = this.world.getBlock(x,y,z);
              if (id === 'table') nearTable = true;
              if (id === 'furnace'){
                const k = this.furnace.key(x,y,z);
                furnaceKeys.push(k);
                const d2 = dx*dx + dy*dy + dz*dz;
                if (d2 < bestD2){ bestD2 = d2; bestKey = k; }
              }
            }
          }
        }

        this.crafting.setMode(nearTable ? '3x3' : '2x2');
        this.furnace.setNearbyKeys(furnaceKeys, bestKey);

        if (this.invUI.open) this.invUI.render();
      }


      // Stats
    this.stats = new StatsSystem();

    // UI refresh
      this.hud.renderHotbar();

      // anim tick (reserved)
      this.anim.update(dt);

      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }


consumeSelectedFood(){
  const slot = this.inventory.slots[this.inventory.selected];
  if (!slot?.id) return false;

  const def = ITEMS?.[slot.id] || null;
  const edible = def?.edible;
  const foodGain = def?.food ?? 0;
  const healGain = def?.heal ?? 0;

  if (!edible || foodGain<=0) return false;

  // consume 1
  slot.count -= 1;
  if (slot.count <= 0){ slot.id=null; slot.count=0; slot.dura=null; }

  this.stats.addFood(foodGain);
  if (healGain>0) this.stats.heal(healGain);

  if (this.audio) this.audio.ui();
  return true;
}

}
