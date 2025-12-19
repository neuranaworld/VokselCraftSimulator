(function(){
  'use strict';
  // ---- File:// mode helper: bundle JSON packs so the game can run without a local web server ----
  const __BUNDLED_JSON__ = {"data/recipes/index.json":{"packName":"default","version":1,"files":["base_2x2.json","tools_3x3.json"]},"data/recipes/base_2x2.json":[{"size":2,"special":"single_wood_anywhere","output":{"id":"plank","count":4},"hint":"Odun → Tahta"},{"size":2,"pattern":["p.","p."],"key":{"p":"plank"},"output":{"id":"stick","count":4},"hint":"Tahta dikey → Çubuk"},{"size":2,"pattern":["pp","pp"],"key":{"p":"plank"},"output":{"id":"table","count":1},"hint":"2x2 Tahta → Craft Masası"}],"data/recipes/tools_3x3.json":[{"size":3,"requiresTable":true,"pattern":["ppp",".s.",".s."],"key":{"p":"plank","s":"stick"},"output":{"id":"pickaxe","count":1},"hint":"Pickaxe (3x3)"},{"size":3,"requiresTable":true,"pattern":["pp.","ps.",".s."],"key":{"p":"plank","s":"stick"},"output":{"id":"axe","count":1},"hint":"Axe (3x3)","mirror":true},{"size":3,"requiresTable":true,"pattern":[".p.",".s.",".s."],"key":{"p":"plank","s":"stick"},"output":{"id":"shovel","count":1},"hint":"Shovel (3x3)"},{"size":3,"requiresTable":true,"pattern":[".p.",".p.",".s."],"key":{"p":"plank","s":"stick"},"output":{"id":"sword","count":1},"hint":"Sword (3x3)"},{"size":3,"requiresTable":true,"pattern":["sss","s.s","sss"],"key":{"s":"stone"},"output":{"id":"furnace","count":1},"hint":"Fırın"}],"data/smelting/index.json":{"packName":"default_smelting","version":1,"files":["smelting_basic.json"]},"data/smelting/smelting_basic.json":[{"in":"iron_ore","out":"iron_ingot","outCount":1,"cookTime":6.0,"name":"Demir Eritme"},{"in":"sand","out":"glass","outCount":1,"cookTime":4.0,"name":"Kum → Cam"},{"in":"wood","out":"charcoal","outCount":1,"cookTime":5.0,"name":"Odun → Kömür"}]};
  if (typeof window !== 'undefined') window.__VCS_BUNDLED_JSON = __BUNDLED_JSON__;

  const __modules__ = Object.create(null);
  const __cache__ = Object.create(null);
  function define(id, fn){ __modules__[id]=fn; }
  function require(id){
    if(__cache__[id]) return __cache__[id].exports;
    const fn = __modules__[id];
    if(!fn) throw new Error('Module not found: '+id);
    const module = { exports: {} };
    __cache__[id]=module;
    fn(module, module.exports, require);
    return module.exports;
  }
  // external: three (loaded as global THREE via <script>)
  define('three', function(module, exports, require){
    module.exports = (typeof globalThis!=='undefined' && globalThis.THREE) ? globalThis.THREE : (typeof window!=='undefined' ? window.THREE : undefined);
  });
  define('three', function(module, exports){ module.exports = (globalThis.THREE || window.THREE); });
  define('js/main.js', function(module, exports, require){
const { App } = require('js/app/App.js');

const LS_WORLDS = 'minicraft_world_list_v1';
const LS_LAST   = 'minicraft_last_world_v1';

function nowISO(){ try{ return new Date().toISOString(); }catch{ return ''; } }

function uid(){
  // lightweight id (good enough for local worlds)
  const r = ()=>Math.floor(Math.random()*0xffffffff).toString(16).padStart(8,'0');
  return 'w_' + r() + r();
}

function loadWorlds(){
  try{
    const raw = localStorage.getItem(LS_WORLDS);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  }catch{ return []; }
}

function saveWorlds(arr){
  try{ localStorage.setItem(LS_WORLDS, JSON.stringify(arr)); }catch{}
}

function setLastWorld(id){
  try{ localStorage.setItem(LS_LAST, String(id||'')); }catch{}
}
function getLastWorld(){
  try{ return localStorage.getItem(LS_LAST) || ''; }catch{ return ''; }
}

function hideGameUI(){
  const hud = document.getElementById('hud');
  const ctr = document.getElementById('controls');
  const inv = document.getElementById('invOverlay');
  const con = document.getElementById('consoleOverlay');
  if (hud) hud.style.display='none';
  if (ctr) ctr.style.display='none';
  if (inv) inv.style.display='none';
  if (con) con.style.display='none';
}

function showGameUI({ cheats=false } = {}){
  const hud = document.getElementById('hud');
  const ctr = document.getElementById('controls');
  if (hud) hud.style.display='';
  if (ctr) ctr.style.display='';
  // console button visibility (also enforced in App)
  const btnCmd = document.getElementById('btnCmd');
  if (btnCmd) btnCmd.style.display = cheats ? '' : 'none';
}

function ensureMenuDOM(){
  let o = document.getElementById('menuOverlay');
  if (o) return o;

  o = document.createElement('div');
  o.id = 'menuOverlay';
  o.innerHTML = `
    <div class="menuShell">
      <div class="menuTop">
        <div class="menuLogo">VoxelCraftSimulator</div>
        <div id="menuSplash" class="menuSplash"></div>
      </div>

      <div class="menuCard">
        <div class="menuScreen active" data-screen="main">
          <div class="menuStack">
            <button id="btnSingle" class="mcBtn primary">Tek Oyuncu</button>
            <button id="btnMulti" class="mcBtn" disabled>Çok Oyuncu (yakında)</button>
            <button id="btnOptions" class="mcBtn">Ayarlar</button>
            <button id="btnQuit" class="mcBtn danger">Çıkış</button>
          </div>
          <div class="menuBottomHint tiny">İpucu: Oyunda <b>MENU</b> tuşu ile kaydedip menüye dönebilirsin.</div>
        </div>

        <div class="menuScreen" data-screen="worlds">
          <div class="menuScreenTitle">Dünya Seç</div>
          <div id="worldList" class="worldList"></div>
          <div class="menuBar">
            <button id="btnWorldPlay" class="mcBtn primary" disabled>Oyna</button>
            <button id="btnWorldCreate" class="mcBtn">Yeni Dünya</button>
            <button id="btnWorldDelete" class="mcBtn danger" disabled>Sil</button>
            <button id="btnWorldBack" class="mcBtn">Geri</button>
          </div>
          <div class="menuBottomHint tiny">Not: Dünya kayıtları tarayıcı (localStorage) içindedir.</div>
        </div>

        <div class="menuScreen" data-screen="create">
          <div class="menuScreenTitle">Yeni Dünya</div>
          <div class="formGrid">
            <div class="formRow">
              <label>Dünya adı</label>
              <input id="nwName" class="formInput" placeholder="Örn: Dünya-1" maxlength="28"/>
            </div>
            <div class="formRow">
              <label>Seed</label>
              <input id="nwSeed" class="formInput" placeholder="Boş bırakırsan rastgele"/>
            </div>

            <div class="formToggles">
              <div class="toggleRow">
                <div>
                  <div style="font-weight:900">Oyun modu</div>
                  <div class="mini">Survival veya Creative</div>
                </div>
                <div class="togglePill" role="group" aria-label="Game mode">
                  <button id="nwModeSurvival" class="active" type="button">Survival</button>
                  <button id="nwModeCreative" type="button">Creative</button>
                </div>
              </div>

              <label class="toggleRow" style="justify-content:flex-start; gap:10px;">
                <input id="nwCheats" type="checkbox"/>
                <span>Hilelere izin ver (admin komutları)</span>
              </label>
            </div>
          </div>

          <div class="menuBar">
            <button id="btnCreateConfirm" class="mcBtn primary">Dünya Oluştur</button>
            <button id="btnCreateCancel" class="mcBtn">İptal</button>
          </div>
        </div>

        <div class="menuScreen" data-screen="options">
          <div class="menuScreenTitle">Ayarlar</div>
          <div class="formGrid">
            <div class="formRow">
              <label>Mobil kontroller</label>
              <input id="optMobile" type="checkbox"/>
            </div>
            <div class="formRow">
              <label>Ses (efekt)</label>
              <input id="optSound" type="checkbox"/>
            </div>
            <div class="formRow">
              <label>Arayüz ölçeği</label>
              <input id="optUIScale" class="formInput" type="number" min="0.7" max="1.6" step="0.1" value="1.0"/>
            </div>
          </div>
          <div class="menuBar">
            <button id="btnOptionsDone" class="mcBtn primary">Bitti</button>
            <button id="btnOptionsBack" class="mcBtn">Geri</button>
          </div>
          <div class="menuBottomHint tiny">Ayarlar cihazına göre kaydedilir.</div>
        </div>

        <div class="menuScreen" data-screen="loading">
          <div class="loadingBox">
            <div id="loadingPct" class="loadingPct">0%</div>
            <div class="loadingFrame"><div id="loadingFill" class="loadingFill"></div></div>
            <div id="loadingText" class="loadingText">Dünya hazırlanıyor...</div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(o);

  // splash
  const splashEl = document.getElementById('menuSplash');
  if (splashEl){
    const splashes = [
      'Blok blok ilerle!',
      'Seed = kader.',
      'Daha az bug, daha çok eğlence.',
      'Chunk dostu menü!',
      'Voxel vibe!'
    ];
    splashEl.textContent = splashes[Math.floor(Math.random()*splashes.length)];
  }

  // state
  if (!window.__VCS_MENU_STATE__) window.__VCS_MENU_STATE__ = { screen:'main', selectedWorldId:null, mode:'survival' };
  const S = window.__VCS_MENU_STATE__;

  // helpers
  function showScreen(name){
    S.screen = name;
    const screens = o.querySelectorAll('.menuScreen');
    screens.forEach(sc=>{
      sc.classList.toggle('active', sc.getAttribute('data-screen')===name);
    });
  }
  window.__VCS_MENU_SHOW__ = showScreen;

  // options init
  const optMobile = document.getElementById('optMobile');
  const optSound = document.getElementById('optSound');
  const optUIScale = document.getElementById('optUIScale');
  try{
    const opts = JSON.parse(localStorage.getItem('vcs_options')||'{}');
    if (optMobile) optMobile.checked = !!opts.mobile;
    if (optSound) optSound.checked = opts.sound!==false;
    if (optUIScale) optUIScale.value = String(opts.uiScale || 1.0);
  }catch(e){}
  function saveOpts(){
    const opts = {
      mobile: !!(optMobile && optMobile.checked),
      sound: (optSound? !!optSound.checked : true),
      uiScale: parseFloat(optUIScale? optUIScale.value : '1') || 1.0
    };
    localStorage.setItem('vcs_options', JSON.stringify(opts));
    // lightweight UI scaling (HUD)
    try{ document.documentElement.style.setProperty('--vcs-ui-scale', String(opts.uiScale)); }catch(e){}
  }
  if (optMobile) optMobile.onchange = saveOpts;
  if (optSound) optSound.onchange = saveOpts;
  if (optUIScale) optUIScale.oninput = saveOpts;

  // mode toggle
  const bSurv = document.getElementById('nwModeSurvival');
  const bCre  = document.getElementById('nwModeCreative');
  function setMode(m){
    S.mode = m;
    if (bSurv) bSurv.classList.toggle('active', m==='survival');
    if (bCre)  bCre.classList.toggle('active', m==='creative');
  }
  if (bSurv) bSurv.onclick = ()=>setMode('survival');
  if (bCre)  bCre.onclick  = ()=>setMode('creative');
  setMode(S.mode || 'survival');

  // main buttons
  const btnSingle = document.getElementById('btnSingle');
  const btnOptions = document.getElementById('btnOptions');
  const btnQuit = document.getElementById('btnQuit');
  if (btnSingle) btnSingle.onclick = ()=>{
    showScreen('worlds');
    renderWorldList(startWorld);
  };
  if (btnOptions) btnOptions.onclick = ()=>showScreen('options');
  if (btnQuit) btnQuit.onclick = ()=>{
    // best-effort: close tab if allowed
    try{ window.close(); }catch(e){}
  };

  // worlds buttons
  const btnWorldBack = document.getElementById('btnWorldBack');
  const btnWorldCreate = document.getElementById('btnWorldCreate');
  const btnWorldPlay = document.getElementById('btnWorldPlay');
  const btnWorldDelete = document.getElementById('btnWorldDelete');

  if (btnWorldBack) btnWorldBack.onclick = ()=>showScreen('main');
  if (btnWorldCreate) btnWorldCreate.onclick = ()=>{ showScreen('create'); };
  if (btnWorldPlay) btnWorldPlay.onclick = ()=>{
    if (!S.selectedWorldId) return;
    const ws = loadWorlds();
    const w = ws.find(x=>x.id===S.selectedWorldId);
    if (w) startWorld(w);
  };
  if (btnWorldDelete) btnWorldDelete.onclick = ()=>{
    if (!S.selectedWorldId) return;
    const ws = loadWorlds();
    const idx = ws.findIndex(x=>x.id===S.selectedWorldId);
    if (idx>=0){
      if (!confirm('Dünya silinsin mi?')) return;
      ws.splice(idx,1);
      saveWorlds(ws);
      S.selectedWorldId = null;
      renderWorldList(startWorld);
    }
  };

  // create buttons
  const btnCreateConfirm = document.getElementById('btnCreateConfirm');
  const btnCreateCancel = document.getElementById('btnCreateCancel');
  if (btnCreateCancel) btnCreateCancel.onclick = ()=>{ showScreen('worlds'); renderWorldList(startWorld); };
  if (btnCreateConfirm) btnCreateConfirm.onclick = ()=>{
    const nameEl = document.getElementById('nwName');
    const seedEl = document.getElementById('nwSeed');
    const cheatsEl = document.getElementById('nwCheats');

    const name = (nameEl?.value || '').trim() || 'Yeni Dünya';
    let seed = (seedEl?.value || '').trim();
    if (!seed) seed = String(Math.floor(Math.random()*1e9));
    const cheats = !!(cheatsEl?.checked);
    const mode = S.mode || 'survival';

    const w = {
      id: uid(),
      name,
      seed: parseInt(seed,10) || 1,
      cheats,
      mode,
      createdAt: nowISO(),
      lastPlayed: nowISO(),
      version: 3
    };
    const ws = loadWorlds();
    ws.push(w);
    saveWorlds(ws);
    setLastWorld(w.id);
    S.selectedWorldId = w.id;

    showScreen('loading');
    menuSetLoading(0, 'Dünya oluşturuluyor...');
    setTimeout(()=>startWorld(w), 60);
  };

  // options buttons
  const btnOptionsDone = document.getElementById('btnOptionsDone');
  const btnOptionsBack = document.getElementById('btnOptionsBack');
  if (btnOptionsDone) btnOptionsDone.onclick = ()=>{ saveOpts(); showScreen('main'); };
  if (btnOptionsBack) btnOptionsBack.onclick = ()=>showScreen('main');

  // expose loading setter
  window.__VCS_MENU_LOADING__ = menuSetLoading;

  function menuSetLoading(pct, text){
    const pctEl = document.getElementById('loadingPct');
    const fillEl = document.getElementById('loadingFill');
    const textEl = document.getElementById('loadingText');
    const p = Math.max(0, Math.min(100, pct|0));
    if (pctEl) pctEl.textContent = p + '%';
    if (fillEl) fillEl.style.transform = 'scaleY(' + (p/100) + ')';
    if (textEl && text) textEl.textContent = text;
  }

  return o;
}


function renderWorldList(startFn){
  const overlay = ensureMenuDOM();
  const list = document.getElementById('worldList');
  const btnPlay = document.getElementById('btnWorldPlay');
  const btnDel  = document.getElementById('btnWorldDelete');

  if (!list) return;

  const S = window.__VCS_MENU_STATE__ || (window.__VCS_MENU_STATE__={});
  const ws = loadWorlds().slice().sort((a,b)=>{
    const ta = Date.parse(a.lastPlayed||a.createdAt||'0')||0;
    const tb = Date.parse(b.lastPlayed||b.createdAt||'0')||0;
    return tb-ta;
  });

  // default selection
  if (!S.selectedWorldId){
    const last = getLastWorld();
    if (last) S.selectedWorldId = last;
    else if (ws[0]) S.selectedWorldId = ws[0].id;
  }

  if (!ws.length){
    list.innerHTML = `<div class="worldEmpty">Henüz dünya yok. <b>Yeni Dünya</b> ile oluşturabilirsin.</div>`;
    if (btnPlay) btnPlay.disabled = true;
    if (btnDel) btnDel.disabled = true;
    return;
  }

  list.innerHTML = '';
  ws.forEach(w=>{
    const el = document.createElement('div');
    el.className = 'worldEntry' + (w.id===S.selectedWorldId ? ' selected' : '');
    const mode = w.mode ? (w.mode==='creative' ? 'Creative' : 'Survival') : 'Survival';
    const lp = w.lastPlayed ? new Date(w.lastPlayed).toLocaleString() : '';
    el.innerHTML = `
      <div class="worldInfo">
        <div class="worldName">${escapeHtml(w.name||'Dünya')}</div>
        <div class="worldMeta">${mode} • Seed: ${w.seed} ${lp ? '• Son: '+lp : ''}</div>
      </div>
      <div class="worldMeta">${w.cheats ? 'Hile: Açık' : 'Hile: Kapalı'}</div>
    `;
    el.onclick = ()=>{
      S.selectedWorldId = w.id;
      renderWorldList(startFn);
    };
    el.ondblclick = ()=>{
      S.selectedWorldId = w.id;
      startFn(w);
    };
    list.appendChild(el);
  });

  const can = !!S.selectedWorldId;
  if (btnPlay) btnPlay.disabled = !can;
  if (btnDel)  btnDel.disabled  = !can;
}


function escapeHtml(s){
  return String(s??'').replace(/[&<>"']/g, (c)=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}
function escapeAttr(s){
  return escapeHtml(s).replace(/"/g,'&quot;');
}

function openMenu(){
  hideGameUI();
  const overlay = ensureMenuDOM();
  overlay.style.display = 'flex';

  // Apply UI scale option (if any)
  try{
    const opts = JSON.parse(localStorage.getItem('vcs_options')||'{}');
    if (opts && opts.uiScale) document.documentElement.style.setProperty('--vcs-ui-scale', String(opts.uiScale));
  }catch(e){}

  // show main screen
  const show = window.__VCS_MENU_SHOW__;
  if (show) show('main');

  // reset loading visuals
  const setL = window.__VCS_MENU_LOADING__;
  if (setL) setL(0, 'Dünya hazırlanıyor...');

  // If we already have worlds, keep selection warm
  try{ renderWorldList(startWorld); }catch(e){}
}


let app = null;

function startWorld(world){
  const overlay = ensureMenuDOM();
  // show a lightweight loading screen so the menu feels "Minecraft-like"
  overlay.style.display = 'flex';
  try{ window.__VCS_MENU_SHOW__ && window.__VCS_MENU_SHOW__('loading'); }catch(e){}
  try{ window.__VCS_MENU_LOADING__ && window.__VCS_MENU_LOADING__(10, 'Dünya hazırlanıyor...'); }catch(e){}

  // update lastPlayed
  const ws = loadWorlds();
  const idx = ws.findIndex(x=>x.id===world.id);
  if (idx>=0){
    ws[idx].lastPlayed = nowISO();
    saveWorlds(ws);
  }
  setLastWorld(world.id);

  // Allow one paint so the loading screen is visible before heavy work
  setTimeout(()=>{
    try{ window.__VCS_MENU_LOADING__ && window.__VCS_MENU_LOADING__(35, 'Texture paketleri yükleniyor...'); }catch(e){}

    showGameUI({ cheats: !!world.cheats });

    // start app
    app = new App({
      mount: document.body,
      worldId: world.id,
      seed: world.seed,
      cheats: !!world.cheats,
      starter: (world.mode==='creative' ? 'creative' : 'empty'),
      onQuit: ()=>{
        // return to menu without losing saves
        try{ if (document.exitPointerLock) document.exitPointerLock(); }catch{}
        openMenu();
      }
    });
    try{ window.__VCS_APP__ = app; }catch(e){}


    // expose for debugging
    window.__MINICRAFT_APP = app;

    try{ window.__VCS_MENU_LOADING__ && window.__VCS_MENU_LOADING__(70, 'Chunk hazırlanıyor...'); }catch(e){}
    app.start();

    // hide menu after start
    requestAnimationFrame(()=>{
      try{ window.__VCS_MENU_LOADING__ && window.__VCS_MENU_LOADING__(100, 'Hazır!'); }catch(e){}
      overlay.style.display = 'none';
    });
  }, 60);
}


window.__VCS_START_WORLD__ = startWorld;
window.__MINICRAFT_QUIT_TO_MENU = ()=>{
  try{
    if (app && typeof app.saveAll === 'function') app.saveAll();
  }catch{}
  try{ if (document.exitPointerLock) document.exitPointerLock(); }catch{}
  openMenu();
};

// Boot: open menu immediately (Minecraft-like)
openMenu();

});

define('js/app/App.js', function(module, exports, require){
const THREE = require('three');const { createTexturePack } = require('js/textures/TextureFactory.js');
const { createCrackTextures } = require('js/textures/CrackTextures.js');
const { createBlockRegistry } = require('js/blocks/BlockRegistry.js');
const { World } = require('js/world/World.js');
const { Player } = require('js/player/Player.js');
const { PlayerInteraction } = require('js/player/Interaction.js');const { InventorySystem } = require('js/systems/InventorySystem.js');
const { CraftingSystem } = require('js/systems/CraftingSystem.js');
const { EquipmentSystem } = require('js/systems/EquipmentSystem.js');
const { LootSystem } = require('js/systems/LootSystem.js');
const { AdminCommands } = require('js/systems/AdminCommands.js');
const { AudioSystem } = require('js/systems/AudioSystem.js');
const { TimeOfDay } = require('js/systems/TimeOfDay.js');
const { RecipePackLoader } = require('js/systems/RecipePackLoader.js');
const { FurnaceSystem } = require('js/systems/FurnaceSystem.js');
const { SmeltingPackLoader } = require('js/systems/SmeltingPackLoader.js');
const { DefaultSmeltingPack } = require('js/data/DefaultSmeltingPack.js');
const { DefaultRecipePack } = require('js/data/DefaultRecipePack.js');const { HUD } = require('js/ui/HUD.js');
const { StatsSystem } = require('js/systems/StatsSystem.js');
const { ITEMS } = require('js/systems/ItemDefinitions.js');
const { InventoryUI } = require('js/ui/InventoryUI.js');
const { MobileControls } = require('js/ui/MobileControls.js');
const { ConsoleUI } = require('js/ui/ConsoleUI.js');const { AnimationManager } = require('js/anim/AnimationManager.js');
class App {
  constructor({ mount, worldId='default', seed=1, cheats=false, starter='empty', onQuit=null } = {}){
    this.mount = mount;
    this.worldId = String(worldId || 'default');
    this.seed = (seed|0) || 1;
    this.cheats = !!cheats;
    this.onQuit = onQuit;
    this.starter = starter || 'empty';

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
    this.inventory = new InventorySystem({ registry: this.registry, iconURL: this.textures.iconURL, starter: this.starter });
    this.crafting = new CraftingSystem({ inventory: this.inventory });
    this.equipment = new EquipmentSystem({ inventory: this.inventory });
    this.furnace = new FurnaceSystem({ inventory: this.inventory, audio: this.audio });
    this.loot = new LootSystem();
    this.anim = new AnimationManager();

    // World / player
    this.world = new World({ scene: this.scene, registry: this.registry, seed: this.seed, worldId: this.worldId });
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

    // Cheats gate (admin console)
    if (!this.cheats){
      const b = document.getElementById('btnCmd');
      if (b) b.style.display = 'none';
    }

    // Menu button
    const btnMenu = document.getElementById('btnMenu');
    if (btnMenu){
      btnMenu.addEventListener('click', ()=>{
        this.audio.ui();
        this.quitToMenu();
      });
    }
  }

  resize(){
    this.camera.aspect = innerWidth/innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
  }
  async start(){
    // Desktop controls (keyboard + mouse)
    this._keys = Object.create(null);
    this._mouseDown = false;
    this._pointerLocked = false;

    const canvas = this.renderer.domElement;

    // Hint text depending on device
    try{
      const fine = window.matchMedia && window.matchMedia('(pointer:fine)').matches;
      const hint = document.getElementById('hint');
      if (hint){
        hint.textContent = fine
          ? 'WASD: hareket • Fare: bakış (tıkla) • Sol tık: kır (basılı) • Sağ tık: koy • Space: zıpla • I: envanter • T: komut'
          : hint.textContent;
      }
    }catch{}

    // Prevent right-click menu over canvas
    canvas.addEventListener('contextmenu', (e)=>e.preventDefault());

    // Pointer lock for mouse look
    const lock = ()=>{
      // don't lock while UI open
      if (this.invUI?.open || this.consoleUI?.open) return;
      if (canvas.requestPointerLock) canvas.requestPointerLock();
    };
    canvas.addEventListener('pointerdown', (e)=>{
      // left click: break (hold) + request pointer lock
      if (e.button === 0){
        lock();
        if (!this.invUI?.open && !this.consoleUI?.open) this.input.breakHeld = true;
      }
      // right click: place
      if (e.button === 2){
        if (!this.invUI?.open && !this.consoleUI?.open) this.input.wantPlace = true;
      }
    }, { passive:false });

    window.addEventListener('pointerup', ()=>{
      this.input.breakHeld = false;
    }, { passive:false });

    document.addEventListener('pointerlockchange', ()=>{
      this._pointerLocked = (document.pointerLockElement === canvas);
    });

    document.addEventListener('mousemove', (e)=>{
      if (!this._pointerLocked) return;
      if (this.invUI?.open || this.consoleUI?.open) return;
      this.input.lookDX += e.movementX || 0;
      this.input.lookDY += e.movementY || 0;
    });

    const onKey = (e, down)=>{
      // don't control game while typing
      const ae = document.activeElement;
      const tag = (ae && ae.tagName) ? ae.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea') return;

      this._keys[e.code] = down;

      if (down){
        // UI toggles
        if (e.code === 'KeyI'){
          this.audio.ui();
          this.invUI.setOpen(!this.invUI.open);
          // exit pointer lock when opening UI
          if (this.invUI.open && document.exitPointerLock) document.exitPointerLock();
        }
        if (e.code === 'KeyT' && this.cheats){
          this.audio.ui();
          this.consoleUI.setOpen(!this.consoleUI.open);
          if (this.consoleUI.open && document.exitPointerLock) document.exitPointerLock();
        }
        // Eat
        if (e.code === 'KeyE') this.input.wantEat = true;
        // Jump (impulse)
        if (e.code === 'Space') this.input.wantJump = true;

        // Hotbar 1-9
        if (e.code && e.code.startsWith('Digit')){
          const n = parseInt(e.code.slice(5), 10);
          if (Number.isFinite(n) && n>=1 && n<=9){
            this.inventory.selected = n-1;
            this.hud?.renderHotbar();
          }
        }
      }

      // stop scroll on space/arrows
      if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', (e)=>onKey(e,true), { passive:false });
    window.addEventListener('keyup', (e)=>onKey(e,false), { passive:false });

    let last = performance.now();

    let streamTick = 0;
    let saveTick = 0;
    let lightTick = 0;
    let craftTick = 0;
    let statusTick = 0;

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
// On file://, browsers block fetch() for local JSON; use embedded packs silently.
if (location.protocol !== 'file:'){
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

if (location.protocol !== 'file:'){
  try{
    const sLoader = new SmeltingPackLoader({ baseUrl: 'data/smelting' });
    const sp = await sLoader.load();
    if (sp?.recipes?.length){
      this.furnace.setRecipes(sp.recipes, { name: sp.packName ?? 'smelt', version: sp.version ?? 1 });
      console.log('[smelting] loaded:', sp.packName, sp.version, sp.recipes.length);
    }
  }catch(e){
    console.warn('[smelting] pack load failed. Using embedded smelting pack.', e);
  }
}
}

    // Load saved player state (pos/inv/time)
    this.loadStateIfAny();

    const frame = (now)=>{
      const dt = Math.min((now-last)/1000, 0.05);
      last = now;

      // Time of day
      this.time.update(dt);
      this.furnace.update(dt);

      // Chunk streaming: update desired set ~5 times/sec
      streamTick += dt;
      if (streamTick >= 0.20){
        streamTick = 0;
        this.world.ensureAround(this.player);
      }
      // Stream a tiny batch per frame to avoid freezing on low-end PCs
      this.world.stepStreaming({ maxLoad: 1, maxUnload: 1 });

      // Save throttle: flush queued chunk saves + player state every ~2 seconds
      saveTick += dt;
      if (saveTick >= 2.0){
        saveTick = 0;
        this.saveAll();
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

// Keyboard movement (keeps mobile joystick if no keys pressed)
if (this._keys){
  const kbX = (this._keys['KeyD']?1:0) - (this._keys['KeyA']?1:0);
  const kbY = (this._keys['KeyW']?1:0) - (this._keys['KeyS']?1:0);
  if (kbX || kbY){
    this.input.moveX = kbX;
    this.input.moveY = kbY;
  }
}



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


      // Stats + HUD
      const active = (!!this.input.breakHeld) || (Math.abs(this.input.moveX) + Math.abs(this.input.moveY) > 0);
      this.stats.update(dt, { active });

      statusTick += dt;
      if (statusTick >= 0.20){
        statusTick = 0;
        if (this.hud){
          this.hud.hp = this.stats.hp;
          this.hud.food = this.stats.food;
          this.hud.renderStatus();
          this.hud.renderHotbar();
        }
      }
      // anim tick (reserved)
      this.anim.update(dt);

      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }



saveAll(){
  try{
    // flush chunk saves
    this.world.flushSaves();

    // player/inv/time/stats state
    const st = {
      v: 1,
      t: (this.time?.time ?? 0),
      player: {
        x: this.player?.pos?.x ?? 0,
        y: this.player?.pos?.y ?? 20,
        z: this.player?.pos?.z ?? 0,
        yaw: this.player?.yaw ?? 0,
        pitch: this.player?.pitch ?? 0
      },
      inv: {
        selected: this.inventory?.selected ?? 0,
        slots: (this.inventory?.slots ?? []).map(s=>({ id:s.id??null, count:s.count??0, dura:(s.dura==null?null:s.dura) }))
      },
      stats: {
        hp: this.stats?.hp ?? 20,
        food: this.stats?.food ?? 20
      }
    };
    if (this.world?.storage?.saveState) this.world.storage.saveState(st);
    else {
      try{ localStorage.setItem(`minicraft_save_v2:world=${this.worldId}:state`, JSON.stringify(st)); }catch{}
    }
  }catch{}
}

loadStateIfAny(){
  try{
    const st = this.world?.storage?.loadState ? this.world.storage.loadState() : null;
    if (!st || typeof st !== 'object') return;

    // time
    if (this.time && Number.isFinite(st.t)) this.time.time = st.t;

    // player
    const p = st.player || {};
    const x = Number(p.x), y = Number(p.y), z = Number(p.z);
    if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)){
      this.player.pos.set(x,y,z);
    }
    const yaw = Number(p.yaw), pitch = Number(p.pitch);
    if (Number.isFinite(yaw)) this.player.yaw = yaw;
    if (Number.isFinite(pitch)) this.player.pitch = pitch;
    this.player.updateCamera();

    // inventory
    const inv = st.inv || {};
    if (Array.isArray(inv.slots) && this.inventory){
      for(let i=0;i<Math.min(inv.slots.length, this.inventory.slots.length); i++){
        const s = inv.slots[i] || {};
        this.inventory.slots[i].id = s.id ?? null;
        this.inventory.slots[i].count = (s.count|0) || 0;
        this.inventory.slots[i].dura = (s.dura==null?null:(s.dura|0));
        // normalize
        if (!this.inventory.slots[i].id || this.inventory.slots[i].count<=0){
          this.inventory.slots[i].id=null; this.inventory.slots[i].count=0; this.inventory.slots[i].dura=null;
        }
      }
      if (Number.isFinite(inv.selected)) this.inventory.selected = Math.max(0, Math.min(8, inv.selected|0));
    }

    // stats
    const ss = st.stats || {};
    if (this.stats){
      const hp = Number(ss.hp), food = Number(ss.food);
      if (Number.isFinite(hp)) this.stats.hp = Math.max(0, Math.min(this.stats.maxHp, hp|0));
      if (Number.isFinite(food)) this.stats.food = Math.max(0, Math.min(this.stats.maxFood, food|0));
    }

    // refresh hud
    if (this.hud){
      this.hud.hp = this.stats.hp;
      this.hud.food = this.stats.food;
      this.hud.renderAll();
    }
  }catch{}
}

quitToMenu(){
  try{ this.saveAll(); }catch{}
  if (this.onQuit) this.onQuit();
  else if (window.__MINICRAFT_QUIT_TO_MENU) window.__MINICRAFT_QUIT_TO_MENU();
  else location.reload();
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

exports.App = App;

  });
  define('js/blocks/BlockRegistry.js', function(module, exports, require){
const THREE = require('three');
function createBlockRegistry(textures){
  // Each block defines how it looks and how it behaves.
  const blocks = [
    { id:'grass',  name:'Çimen',    placeable:true, breakTime:0.45, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.grassTop.tex }) },

    { id:'dirt',   name:'Toprak',   placeable:true, breakTime:0.50, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.dirt.tex }) },

    { id:'stone',  name:'Taş',      placeable:true, breakTime:0.65, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.stone.tex }) },

    // Ores (stone base + colored dots)
    { id:'coal_ore',   name:'Kömür Cevheri', placeable:true, breakTime:0.75, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: (textures.pack.coal_ore?.tex ?? textures.pack.stone.tex) }) },

    { id:'iron_ore',   name:'Demir Cevheri', placeable:true, breakTime:0.80, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: (textures.pack.iron_ore?.tex ?? textures.pack.stone.tex) }) },

    { id:'diamond_ore',name:'Elmas Cevheri', placeable:true, breakTime:0.90, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: (textures.pack.diamond_ore?.tex ?? textures.pack.stone.tex) }) },

    { id:'sand',   name:'Kum',      placeable:true, breakTime:0.40, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.sand.tex }) },

    { id:'plank',  name:'Tahta',    placeable:true, breakTime:0.40, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.plank.tex }) },

    { id:'table',  name:'Craft Masası', placeable:true, breakTime:0.55, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.plank.tex }) },

    { id:'furnace', name:'Fırın', placeable:true, breakTime:0.85, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: (textures.pack.furnace?.tex ?? textures.pack.stone.tex) }) },

    { id:'wood',   name:'Odun',     placeable:true, breakTime:0.55, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.wood.tex }) },

    { id:'leaves', name:'Yaprak',   placeable:true, breakTime:0.25, opaque:false,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.leaves.tex, transparent:true, alphaTest:0.15 }) },

    { id:'brick',  name:'Tuğla',    placeable:true, breakTime:0.70, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.brick.tex }) },

    { id:'obs',    name:'Obsidyen', placeable:true, breakTime:1.25, opaque:true,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.obs.tex }) },

    { id:'glass',  name:'Cam',      placeable:true, breakTime:0.55, opaque:false,
      mat: new THREE.MeshLambertMaterial({ map: textures.pack.glass.tex, transparent:true, opacity:0.55 }) },
  ];

  const byId = new Map(blocks.map(b => [b.id, b]));
  return {
    blocks,
    get(id){ return byId.get(id); },
    has(id){ return byId.has(id); }
  };
}

exports.createBlockRegistry = createBlockRegistry;

  });
  define('js/textures/TextureFactory.js', function(module, exports, require){
const THREE = require('three');
function makeNoiseTex({ base, spotsA, spotsB }){
  const c=document.createElement('canvas');
  c.width=c.height=16;
  const g=c.getContext('2d');
  g.fillStyle=base; g.fillRect(0,0,16,16);
  g.fillStyle=spotsA;
  for(let i=0;i<34;i++) g.fillRect((Math.random()*16)|0,(Math.random()*16)|0,1,1);
  g.fillStyle=spotsB;
  for(let i=0;i<22;i++) g.fillRect((Math.random()*16)|0,(Math.random()*16)|0,1,1);
  const t=new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1,1);
  return { tex:t, canvas:c };
}


function makeIcon(drawFn){
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  drawFn(g);
  const url = c.toDataURL();
  return { canvas:c, url };
}

function icon_bg(g){
  g.fillStyle = 'rgba(0,0,0,0)';
  g.fillRect(0,0,16,16);
}

function icon_stick(g){
  icon_bg(g);
  g.fillStyle = '#caa46b';
  for(let i=3;i<13;i++){
    g.fillRect(i, 10 - ((i-3)/3|0), 1, 3);
  }
  g.fillStyle = '#8a6a3a';
  g.fillRect(5,8,2,1);
  g.fillRect(9,6,2,1);
}

function toolHeadColor(mat){
  if (mat==='wood') return '#b78a4b';
  if (mat==='stone') return '#8a8f98';
  if (mat==='iron') return '#c8ccd3';
  if (mat==='diamond') return '#39d2cc';
  return '#8a8f98';
}

function icon_tool(g, kind, mat='wood'){
  icon_bg(g);
  // handle
  g.fillStyle = '#7a5a2b';
  g.fillRect(7, 6, 2, 9);
  g.fillStyle = '#a3773a';
  g.fillRect(7, 8, 2, 7);

  const head = toolHeadColor(mat);
  if (kind==='pickaxe'){
    g.fillStyle = head;
    g.fillRect(4,5,8,2);
    g.fillRect(3,6,2,1);
    g.fillRect(11,6,2,1);
  } else if (kind==='axe'){
    g.fillStyle = head;
    g.fillRect(6,4,5,3);
    g.fillRect(5,5,1,2);
  } else if (kind==='shovel'){
    g.fillStyle = head;
    g.fillRect(6,4,4,3);
    g.fillRect(7,3,2,1);
  } else if (kind==='sword'){
    g.fillStyle = head;
    g.fillRect(7,2,2,8);
    g.fillRect(6,9,4,1);
    g.fillStyle = '#d6c06a';
    g.fillRect(6,10,4,2);
  }
}

function tex_ore(baseTex, dots){
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(baseTex, 0, 0);
  for (const d of dots){
    g.fillStyle = d.color;
    g.fillRect(d.x, d.y, 2, 2);
  }
  return c;
}

function oreDots(kind){
  if (kind==='coal') return [
    {x:3,y:4,color:'#2a2a2a'},{x:10,y:3,color:'#1f1f1f'},{x:7,y:9,color:'#2c2c2c'},{x:4,y:11,color:'#242424'}
  ];
  if (kind==='iron') return [
    {x:3,y:5,color:'#caa46b'},{x:10,y:4,color:'#b88755'},{x:7,y:10,color:'#c49a63'},{x:5,y:12,color:'#a87a49'}
  ];
  if (kind==='diamond') return [
    {x:3,y:5,color:'#3bd6d0'},{x:10,y:4,color:'#2bc1bc'},{x:7,y:10,color:'#44e6df'},{x:5,y:12,color:'#21b5b1'}
  ];
  return [];
}

function icon_ore(g, kind){
  icon_bg(g);
  g.fillStyle = '#7a7a7a'; g.fillRect(2,2,12,12);
  g.fillStyle = '#6a6a6a'; g.fillRect(2,2,12,2); g.fillRect(2,2,2,12);
  const dots = oreDots(kind);
  for(const d of dots){
    g.fillStyle = d.color;
    g.fillRect(d.x, d.y, 2, 2);
  }
}

function icon_coal(g){
  icon_bg(g);
  g.fillStyle='#2d2d2d'; g.fillRect(4,5,8,7);
  g.fillStyle='#1a1a1a'; g.fillRect(6,4,5,2);
  g.fillStyle='#3a3a3a'; g.fillRect(5,7,2,2); g.fillRect(10,8,2,2);
}

function icon_charcoal(g){
  icon_bg(g);
  g.fillStyle='#3b2a1a'; g.fillRect(4,5,8,7);
  g.fillStyle='#1f140c'; g.fillRect(6,4,5,2);
  g.fillStyle='#4b3724'; g.fillRect(5,7,2,2); g.fillRect(10,8,2,2);
}

function icon_ingot(g){
  icon_bg(g);
  g.fillStyle='#d9d9d9'; g.fillRect(3,7,10,4);
  g.fillStyle='#b8b8b8'; g.fillRect(4,6,8,1); g.fillRect(4,11,8,1);
  g.fillStyle='#f0f0f0'; g.fillRect(4,7,2,1);
}

function icon_diamond(g){
  icon_bg(g);
  g.fillStyle='#39d7cf';
  g.fillRect(7,3,2,2);
  g.fillRect(6,5,4,2);
  g.fillRect(5,7,6,3);
  g.fillStyle='#2bbdb6';
  g.fillRect(6,9,4,1);
  g.fillStyle='#63efe8';
  g.fillRect(7,6,2,1);
}

function icon_furnace(g){
  icon_bg(g);
  g.fillStyle='#7f7f7f'; g.fillRect(2,2,12,12);
  g.fillStyle='#6a6a6a'; g.fillRect(2,2,12,2); g.fillRect(2,2,2,12);
  // opening
  g.fillStyle='#2a2a2a'; g.fillRect(5,8,6,3);
  // top slot
  g.fillStyle='#4a4a4a'; g.fillRect(5,4,6,2);
  g.fillStyle='#9a9a9a'; g.fillRect(4,6,8,1);
}

function makeOverlayTex(baseTex, overlayFn){
  const c=document.createElement('canvas');
  c.width=c.height=16;
  const g=c.getContext('2d');
  g.imageSmoothingEnabled=false;
  g.drawImage(baseTex,0,0);
  overlayFn(g);
  const t=new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1,1);
  return { tex:t, canvas:c };
}

function makeOreTex(kind, stoneCanvas){
  const dots = {
    coal:   [{x:3,y:4,c:'#2a2a2a'},{x:10,y:3,c:'#1f1f1f'},{x:7,y:9,c:'#2c2c2c'},{x:4,y:11,c:'#242424'}],
    iron:   [{x:3,y:5,c:'#caa46b'},{x:10,y:4,c:'#b88755'},{x:7,y:10,c:'#c49a63'},{x:5,y:12,c:'#a87a49'}],
    diamond:[{x:3,y:5,c:'#3bd6d0'},{x:10,y:4,c:'#2bc1bc'},{x:7,y:10,c:'#44e6df'},{x:5,y:12,c:'#21b5b1'}],
  }[kind] ?? [];
  return makeOverlayTex(stoneCanvas, (g)=>{
    for (const d of dots){
      g.fillStyle=d.c;
      g.fillRect(d.x,d.y,2,2);
    }
  });
}

function makeFurnaceTex(stoneCanvas){
  return makeOverlayTex(stoneCanvas, (g)=>{
    // front details
    g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(3,3,10,10);
    g.fillStyle='#2a2a2a'; g.fillRect(5,9,6,3);
    g.fillStyle='#4a4a4a'; g.fillRect(5,5,6,2);
    g.fillStyle='#9a9a9a'; g.fillRect(4,7,8,1);
  });
}

function icon_table(g){
  icon_bg(g);
  g.fillStyle = '#b78a4b';
  g.fillRect(2,2,12,12);
  g.fillStyle = '#a97b40';
  g.fillRect(2,2,12,2);
  g.fillRect(2,2,2,12);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(4,4,8,8);
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.fillRect(4,4,8,2);
}
function createTexturePack(){
  const pack = {
    grassTop: makeNoiseTex({ base:'#3fa34d', spotsA:'#2d7f3a', spotsB:'#55c76a' }),
    dirt:     makeNoiseTex({ base:'#7a5a2b', spotsA:'#6b4e25', spotsB:'#8b6a34' }),
    stone:    makeNoiseTex({ base:'#8a8f98', spotsA:'#7a7f86', spotsB:'#a3a8b0' }),
    sand:     makeNoiseTex({ base:'#d8c07a', spotsA:'#c9b06b', spotsB:'#ead899' }),
    plank:    makeNoiseTex({ base:'#b78a4b', spotsA:'#a97b40', spotsB:'#c79b5d' }),
    wood:     makeNoiseTex({ base:'#7a4e2b', spotsA:'#644024', spotsB:'#8a5f33' }),
    leaves:   makeNoiseTex({ base:'#2e8b57', spotsA:'#1f6a41', spotsB:'#3fbf78' }),
    brick:    makeNoiseTex({ base:'#b5483f', spotsA:'#9d3d36', spotsB:'#cc5a50' }),
    obs:      makeNoiseTex({ base:'#2a1b3d', spotsA:'#3c2558', spotsB:'#1f132c' }),
    glass:    makeNoiseTex({ base:'rgba(183,225,255,.45)', spotsA:'rgba(255,255,255,.18)', spotsB:'rgba(255,255,255,.12)' }),
    tool:     makeNoiseTex({ base:'#7b5a2b', spotsA:'#5f4522', spotsB:'#a3773a' }),
  };

  // Derived textures (ores + furnace) based on stone
  try{
    const stoneCanvas = pack.stone.canvas;
    pack.coal_ore = makeOreTex('coal', stoneCanvas);
    pack.iron_ore = makeOreTex('iron', stoneCanvas);
    pack.diamond_ore = makeOreTex('diamond', stoneCanvas);
    pack.furnace = makeFurnaceTex(stoneCanvas);
  }catch{}


  // icons as data URLs
  const iconURL = {};
  for (const [k,v] of Object.entries(pack)){
    try { iconURL[k] = v.canvas.toDataURL(); } catch { /* ignore */ }
  }

// Extra item icons



function icon_apple(g){
  icon_bg(g);
  // stem
  g.fillStyle = '#3a2a12';
  g.fillRect(8,3,1,2);
  // leaf
  g.fillStyle = '#1f7a2a';
  g.fillRect(9,3,2,1);
  g.fillRect(10,4,1,1);

  // body
  g.fillStyle = '#c01818';
  g.fillRect(6,5,4,1);
  g.fillRect(5,6,6,4);
  g.fillRect(6,10,4,2);

  // darker bottom
  g.fillStyle = '#8f0f0f';
  g.fillRect(6,11,4,1);

  // highlight
  g.fillStyle = '#e04a4a';
  g.fillRect(6,7,1,2);
}

const extra = {
  stick:  makeIcon(icon_stick).url,
  // Wood tools
  pickaxe: makeIcon((g)=>icon_tool(g,'pickaxe','wood')).url,
  axe:     makeIcon((g)=>icon_tool(g,'axe','wood')).url,
  shovel:  makeIcon((g)=>icon_tool(g,'shovel','wood')).url,
  sword:   makeIcon((g)=>icon_tool(g,'sword','wood')).url,

  // Stone tools
  stone_pickaxe: makeIcon((g)=>icon_tool(g,'pickaxe','stone')).url,
  stone_axe:     makeIcon((g)=>icon_tool(g,'axe','stone')).url,
  stone_shovel:  makeIcon((g)=>icon_tool(g,'shovel','stone')).url,
  stone_sword:   makeIcon((g)=>icon_tool(g,'sword','stone')).url,

  // Iron tools
  iron_pickaxe: makeIcon((g)=>icon_tool(g,'pickaxe','iron')).url,
  iron_axe:     makeIcon((g)=>icon_tool(g,'axe','iron')).url,
  iron_shovel:  makeIcon((g)=>icon_tool(g,'shovel','iron')).url,
  iron_sword:   makeIcon((g)=>icon_tool(g,'sword','iron')).url,

  // Diamond tools
  diamond_pickaxe: makeIcon((g)=>icon_tool(g,'pickaxe','diamond')).url,
  diamond_axe:     makeIcon((g)=>icon_tool(g,'axe','diamond')).url,
  diamond_shovel:  makeIcon((g)=>icon_tool(g,'shovel','diamond')).url,
  diamond_sword:   makeIcon((g)=>icon_tool(g,'sword','diamond')).url,
  table:   makeIcon(icon_table).url,
  furnace: makeIcon(icon_furnace).url,
  coal:    makeIcon(icon_coal).url,
  charcoal:makeIcon(icon_charcoal).url,
  iron_ingot: makeIcon(icon_ingot).url,
  diamond: makeIcon(icon_diamond).url,
  coal_ore: makeIcon((g)=>icon_ore(g,'coal')).url,
  iron_ore: makeIcon((g)=>icon_ore(g,'iron')).url,
  diamond_ore: makeIcon((g)=>icon_ore(g,'diamond')).url,
  apple:   makeIcon(icon_apple).url
};
Object.assign(iconURL, extra);

return { pack, iconURL };

}

exports.createTexturePack = createTexturePack;

  });
  define('js/textures/CrackTextures.js', function(module, exports, require){
const THREE = require('three');
// Generates Minecraft-like crack overlay textures (10 stages).
// We keep it lightweight and deterministic enough for the demo.
function createCrackTextures(){
  const textures = [];

  for (let stage = 0; stage < 10; stage++){
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');

    // transparent background
    g.clearRect(0,0,c.width,c.height);

    // Draw cracks: more dense with higher stage
    const lines = 12 + stage * 7;
    g.lineWidth = 2.0;
    g.strokeStyle = `rgba(255,255,255,${0.18 + stage*0.04})`;

    // Slight pixelated feel: draw with sharp joins
    g.lineJoin = 'miter';
    g.lineCap  = 'butt';

    // Grid based random-ish seeds for repeatable but varied look per stage
    function rnd(i){
      // cheap deterministic pseudo-random based on stage + i
      const x = Math.sin((stage+1)*999 + i*17.73) * 43758.5453;
      return x - Math.floor(x);
    }

    for (let i=0;i<lines;i++){
      const x0 = Math.floor(rnd(i*3+0) * 64);
      const y0 = Math.floor(rnd(i*3+1) * 64);
      const x1 = Math.floor(rnd(i*3+2) * 64);
      const y1 = Math.floor(rnd(i*3+3) * 64);

      // break into jagged segments
      const segs = 3 + (stage>=6 ? 2 : 0);
      let px=x0, py=y0;
      g.beginPath();
      g.moveTo(px,py);
      for (let s=1;s<=segs;s++){
        const t=s/segs;
        const nx = x0 + (x1-x0)*t + (rnd(i*11+s*7)-0.5) * (6 + stage*0.6);
        const ny = y0 + (y1-y0)*t + (rnd(i*13+s*9)-0.5) * (6 + stage*0.6);
        g.lineTo(Math.floor(nx), Math.floor(ny));
      }
      g.stroke();
    }

    // add few darker lines for depth at later stages
    if (stage >= 4){
      g.lineWidth = 1.0;
      g.strokeStyle = `rgba(0,0,0,${0.12 + (stage-4)*0.03})`;
      const dl = 6 + (stage-4)*4;
      for (let i=0;i<dl;i++){
        const x0 = Math.floor(rnd(200+i*5) * 64);
        const y0 = Math.floor(rnd(210+i*5) * 64);
        const x1 = Math.floor(rnd(220+i*5) * 64);
        const y1 = Math.floor(rnd(230+i*5) * 64);
        g.beginPath();
        g.moveTo(x0,y0);
        g.lineTo(x1,y1);
        g.stroke();
      }
    }

    // Make a THREE texture
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;

    textures.push(tex);
  }

  // One material per stage (cheap, easy switching)
  const materials = textures.map((t)=>new THREE.MeshBasicMaterial({
    map: t,
    transparent: true,
    opacity: 0.95,
    depthTest: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  }));

  return { textures, materials };
}

exports.createCrackTextures = createCrackTextures;

  });
  define('js/world/WorldGenerator.js', function(module, exports, require){
const { fbm2, fbm3, hash2i } = require('js/utils/noise.js');
// Biome selection by low-frequency noise
function biomeAt(wx, wz, seed){
  const b = fbm2(wx*0.01, wz*0.01, seed+101, 3); // 0..1
  if (b < 0.33) return 'desert';
  if (b > 0.70) return 'forest';
  return 'plains';
}

function heightAt(wx, wz, seed, biome){
  const n = fbm2(wx*0.05, wz*0.05, seed, 4); // 0..1
  let base = 8, amp = 10;
  if (biome==='desert'){ base = 7; amp = 8; }
  if (biome==='forest'){ base = 9; amp = 10; }
  return Math.max(2, Math.floor(base + n*amp));
}

function placeOres(chunk, lx, y, lz, wx, wz, seed){
  const cur = chunk.getLocal(lx,y,lz);
  if (cur !== 'stone') return;

  // Coal: common
  if (y >= 6 && y <= 34){
    const n = fbm3(wx*0.12, y*0.12, wz*0.12, seed+301, 2);
    if (n > 0.80){ chunk.setLocal(lx,y,lz,'coal_ore'); return; }
  }
  // Iron: less common
  if (y >= 5 && y <= 24){
    const n = fbm3(wx*0.14, y*0.14, wz*0.14, seed+401, 2);
    if (n > 0.84){ chunk.setLocal(lx,y,lz,'iron_ore'); return; }
  }
  // Diamond: rare, deep
  if (y >= 3 && y <= 12){
    const n = fbm3(wx*0.18, y*0.18, wz*0.18, seed+501, 2);
    if (n > 0.90){ chunk.setLocal(lx,y,lz,'diamond_ore'); return; }
  }
}
function generateChunkTerrain({ chunk, seed=1 }){
  const S = chunk.size;
  const ox = chunk.cx * S;
  const oz = chunk.cz * S;

  // 1) Surface + underground
  for(let lx=0; lx<S; lx++){
    for(let lz=0; lz<S; lz++){
      const wx = ox + lx;
      const wz = oz + lz;

      const biome = biomeAt(wx, wz, seed);
      const h = Math.min(chunk.height-2, heightAt(wx, wz, seed, biome));

      let top='grass', under='dirt';
      if (biome==='desert'){ top='sand'; under='sand'; }

      chunk.setLocal(lx, h, lz, top);

      for(let y=h-1; y>=0; y--){
        if (y > h-4) chunk.setLocal(lx, y, lz, under);
        else chunk.setLocal(lx, y, lz, 'stone');
      }

      // Trees (forest>plains>desert)
      const treeChance = (biome==='forest') ? 0.020 : (biome==='plains' ? 0.007 : 0.0);
      const r = hash2i(wx, wz, seed+777);
      if (treeChance>0 && r < treeChance && h < chunk.height-8){
        const th = h+1;
        const trunk = 3 + (((wx*13 + wz*17 + seed*101)>>3) & 1);
        for(let i=0;i<trunk;i++) chunk.setLocal(lx, th+i, lz, 'wood');

        const leafY = th + trunk;
        for(let ay=-2; ay<=2; ay++){
          for(let ax=-2; ax<=2; ax++){
            for(let az=-2; az<=2; az++){
              const dist = Math.abs(ax)+Math.abs(az)+Math.abs(ay);
              if (dist > 5) continue;
              const tx=lx+ax, ty=leafY+ay, tz=lz+az;
              if (tx<0||tx>=S||tz<0||tz>=S||ty<0||ty>=chunk.height) continue;
              if (!chunk.getLocal(tx,ty,tz)) chunk.setLocal(tx,ty,tz,'leaves');
            }
          }
        }
      }
    }
  }

  // 2) Caves carving
  for(let lx=0; lx<S; lx++){
    for(let lz=0; lz<S; lz++){
      const wx = ox + lx;
      const wz = oz + lz;
      for(let y=2; y<chunk.height-2; y++){
        const id = chunk.getLocal(lx,y,lz);
        if (!id) continue;

        // preserve top area
        if (y >= 22 && (id==='dirt' || id==='grass' || id==='sand' || id==='leaves' || id==='wood')) continue;

        const n = fbm3(wx*0.08, y*0.08, wz*0.08, seed+900, 3);
        const depth = 1 - Math.min(1, y / 38);
        const thr = 0.78 - depth*0.10;
        if (n > thr){
          chunk.setLocal(lx,y,lz,null);
        }
      }
    }
  }

  // 3) Ores
  for(let lx=0; lx<S; lx++){
    for(let lz=0; lz<S; lz++){
      const wx = ox + lx;
      const wz = oz + lz;
      for(let y=3; y<chunk.height-3; y++){
        placeOres(chunk, lx, y, lz, wx, wz, seed);
      }
    }
  }
}

exports.generateChunkTerrain = generateChunkTerrain;

  });
  define('js/world/World.js', function(module, exports, require){
const THREE = require('three');
const { Chunk } = require('js/world/Chunk.js');
const { generateChunkTerrain } = require('js/world/WorldGenerator.js');
const { WorldStorage } = require('js/world/WorldStorage.js');
class World {
  constructor({ scene, registry, seed=1, worldId='default' }){
    this.scene = scene;
    this.registry = registry;
    this.seed = seed;

    this.CHUNK_SIZE = 16;
    this.CHUNK_HEIGHT = 48;
    this.VIEW_DIST = 3;

    this.chunks = new Map();
    this.chunkKey = (cx,cz)=>`${cx},${cz}`;

    this.group = new THREE.Group();
    this.group.name = 'WorldChunks';
    this.scene.add(this.group);

    // Persistence
    this.storage = new WorldStorage({ worldId, seed: this.seed });
    this.saveQueue = new Set();

    // Streaming queues (avoid blocking when many chunks load)
    this.desired = new Set();
    this.loadQueue = [];
    this.unloadQueue = [];
    this.queuedLoad = new Set();
    this.queuedUnload = new Set();

    // initial load near origin (queued)
    this.ensureAround({ pos: new THREE.Vector3(0,0,0) });
    for(let i=0;i<6;i++) this.stepStreaming({ maxLoad: 4, maxUnload: 0 });
  }

  isOpaque(id){
    const def = this.registry.get(id);
    // default opaque unless explicitly false
    return def ? (def.opaque !== false) : true;
  }

  worldToChunk(x,z){
    const s=this.CHUNK_SIZE;
    return { cx: Math.floor(x/s), cz: Math.floor(z/s) };
  }

  getChunk(cx,cz){
    return this.chunks.get(this.chunkKey(cx,cz)) ?? null;
  }

  _createChunk(cx,cz){
    return new Chunk({
      cx, cz,
      size: this.CHUNK_SIZE,
      height: this.CHUNK_HEIGHT,
      registry: this.registry
    });
  }

  // Gets block id at world coords WITHOUT loading chunks
  getBlock(x,y,z){
    const { cx, cz } = this.worldToChunk(x,z);
    const chunk = this.getChunk(cx,cz);
    if (!chunk) return null;

    const lx = x - cx*this.CHUNK_SIZE;
    const lz = z - cz*this.CHUNK_SIZE;
    if (y<0 || y>=this.CHUNK_HEIGHT) return null;

    return chunk.getLocal(lx,y,lz) ?? null;
  }

  _rebuildChunkIfLoaded(cx,cz){
    const ch = this.getChunk(cx,cz);
    if (!ch) return;
    ch.rebuild({
      getBlockWorld: (x,y,z)=>this.getBlock(x,y,z),
      isOpaque: (id)=>this.isOpaque(id)
    });
  }

  loadChunk(cx,cz){
    const k=this.chunkKey(cx,cz);
    if (this.chunks.has(k)) return this.chunks.get(k);

    const chunk = this._createChunk(cx,cz);

    // If saved, load from storage; else generate new terrain.
    const saved = this.storage.load(cx,cz);
    if (saved && Array.isArray(saved.blocks)){
      chunk.loadFromList(saved.blocks);
    } else {
      generateChunkTerrain({ chunk, seed: this.seed });
      chunk.dirty = false;
    }

    this.chunks.set(k, chunk);
    this.group.add(chunk.group);

    // Build mesh after insertion so neighbor queries work
    chunk.rebuild({
      getBlockWorld: (x,y,z)=>this.getBlock(x,y,z),
      isOpaque: (id)=>this.isOpaque(id)
    });

    // Rebuild neighbors to remove boundary faces now that this chunk exists
    this._rebuildChunkIfLoaded(cx-1,cz);
    this._rebuildChunkIfLoaded(cx+1,cz);
    this._rebuildChunkIfLoaded(cx,cz-1);
    this._rebuildChunkIfLoaded(cx,cz+1);

    return chunk;
  }

  unloadChunk(cx,cz){
    const k=this.chunkKey(cx,cz);
    const chunk=this.chunks.get(k);
    if (!chunk) return;

    if (chunk.dirty || this.saveQueue.has(k)){
      this._saveChunk(cx,cz,chunk);
    }

    this.group.remove(chunk.group);
    this.chunks.delete(k);
    this.saveQueue.delete(k);

    // Neighbors might now need boundary faces back
    this._rebuildChunkIfLoaded(cx-1,cz);
    this._rebuildChunkIfLoaded(cx+1,cz);
    this._rebuildChunkIfLoaded(cx,cz-1);
    this._rebuildChunkIfLoaded(cx,cz+1);
  }

  _saveChunk(cx,cz,chunk){
    const data = {
      v: 1,
      cx, cz,
      size: chunk.size,
      height: chunk.height,
      blocks: chunk.toList()
    };
    this.storage.save(cx,cz,data);
    chunk.dirty = false;
  }

  flushSaves(){
    for (const k of Array.from(this.saveQueue.values())){
      const chunk = this.chunks.get(k);
      if (!chunk) { this.saveQueue.delete(k); continue; }
      if (chunk.dirty){
        const [cx,cz]=k.split(',').map(Number);
        this._saveChunk(cx,cz,chunk);
      }
      this.saveQueue.delete(k);
    }
  }

ensureAround(player){
  const px = player.pos?.x ?? 0;
  const pz = player.pos?.z ?? 0;
  const { cx:pcx, cz:pcz } = this.worldToChunk(px,pz);

  // Minimal synchronous loads to prevent falling through the world.
  // Instead of loading a whole 3x3 instantly (which can freeze on low-end PCs),
  // we load only the current chunk + boundary neighbors if the player is near an edge.
  const fx = Math.floor(px);
  const fz = Math.floor(pz);
  const lx = fx - pcx*this.CHUNK_SIZE;
  const lz = fz - pcz*this.CHUNK_SIZE;
  const edge = 2;
  const critical = new Set();
  const ck = (cx,cz)=>this.chunkKey(cx,cz);
  critical.add(ck(pcx,pcz));
  const west  = (lx < edge);
  const east  = (lx > this.CHUNK_SIZE-1-edge);
  const north = (lz < edge);
  const south = (lz > this.CHUNK_SIZE-1-edge);
  if (west)  critical.add(ck(pcx-1, pcz));
  if (east)  critical.add(ck(pcx+1, pcz));
  if (north) critical.add(ck(pcx, pcz-1));
  if (south) critical.add(ck(pcx, pcz+1));
  if (west && north)  critical.add(ck(pcx-1, pcz-1));
  if (west && south)  critical.add(ck(pcx-1, pcz+1));
  if (east && north)  critical.add(ck(pcx+1, pcz-1));
  if (east && south)  critical.add(ck(pcx+1, pcz+1));

  const want = new Set();
  const cand = [];

  for(let dz=-this.VIEW_DIST; dz<=this.VIEW_DIST; dz++){
    for(let dx=-this.VIEW_DIST; dx<=this.VIEW_DIST; dx++){
      const cx=pcx+dx, cz=pcz+dz;
      const k=this.chunkKey(cx,cz);
      want.add(k);


      const dist2 = dx*dx + dz*dz;

      if (!this.chunks.has(k) && !this.queuedLoad.has(k)){
        if (critical.has(k)){
          this.loadChunk(cx,cz);
        } else {
          cand.push({ cx, cz, k, dist2 });
          this.queuedLoad.add(k);
        }
      }
    }
  }

  // Sort so nearer chunks load first
  cand.sort((a,b)=>a.dist2 - b.dist2);
  for(const j of cand) this.loadQueue.push(j);

  // Queue unloads
  for(const k of Array.from(this.chunks.keys())){
    if (!want.has(k) && !this.queuedUnload.has(k)){
      const [cx,cz] = k.split(',').map(Number);
      this.unloadQueue.push({ cx, cz, k });
      this.queuedUnload.add(k);
    }
  }

  this.desired = want;
}

stepStreaming({ maxLoad=1, maxUnload=1 } = {}){
  maxLoad = Math.max(0, maxLoad|0);
  maxUnload = Math.max(0, maxUnload|0);

  // Unload first (free memory)
  for(let i=0;i<maxUnload;i++){
    const job = this.unloadQueue.shift();
    if (!job) break;
    this.queuedUnload.delete(job.k);
    if (this.desired.has(job.k)) continue;
    if (this.chunks.has(job.k)) this.unloadChunk(job.cx, job.cz);
  }

  // Load (keep gameplay smooth)
  if (this.loadQueue.length > 1){
    // light resort (queue can accumulate)
    this.loadQueue.sort((a,b)=>a.dist2 - b.dist2);
  }
  for(let i=0;i<maxLoad;i++){
    const job = this.loadQueue.shift();
    if (!job) break;
    this.queuedLoad.delete(job.k);
    if (!this.desired.has(job.k)) continue;
    this.loadChunk(job.cx, job.cz);
  }
}

  setBlock(x,y,z,id){
    const { cx, cz } = this.worldToChunk(x,z);
    const chunk = this.loadChunk(cx,cz);

    const lx = x - cx*this.CHUNK_SIZE;
    const lz = z - cz*this.CHUNK_SIZE;
    if (y<0 || y>=this.CHUNK_HEIGHT) return;

    chunk.setLocal(lx,y,lz,id);
    chunk.rebuild({
      getBlockWorld: (x,y,z)=>this.getBlock(x,y,z),
      isOpaque: (id)=>this.isOpaque(id)
    });

    // Neighbor chunks need rebuild if we changed a boundary block
    if (lx === 0) this._rebuildChunkIfLoaded(cx-1, cz);
    if (lx === this.CHUNK_SIZE-1) this._rebuildChunkIfLoaded(cx+1, cz);
    if (lz === 0) this._rebuildChunkIfLoaded(cx, cz-1);
    if (lz === this.CHUNK_SIZE-1) this._rebuildChunkIfLoaded(cx, cz+1);

    // Queue save
    this.saveQueue.add(this.chunkKey(cx,cz));
  }

  canPlaceAt(player, x,y,z){
    const px = Math.floor(player.pos.x);
    const py = Math.floor(player.pos.y);
    const pz = Math.floor(player.pos.z);
    if (x===px && z===pz && (y===py || y===py+1)) return false;
    return !this.getBlock(x,y,z);
  }

  getTargets(){
    return [this.group];
  }

  clearSavedWorld(){
    this.storage.clearAll();
  }
}

exports.World = World;

  });
  define('js/world/Chunk.js', function(module, exports, require){
const THREE = require('three');
const { buildGreedyMeshes } = require('js/world/meshing/GreedyMesher.js');
class Chunk {
  constructor({ cx, cz, size, height, registry }){
    this.cx = cx;
    this.cz = cz;
    this.size = size;
    this.height = height;
    this.registry = registry;

    this.blocks = new Map(); // localKey -> id
    this.key = (lx,ly,lz)=>`${lx},${ly},${lz}`;

    this.group = new THREE.Group();
    this.group.userData.cx = cx;
    this.group.userData.cz = cz;

    this._meshes = [];
    this.dirty = false;
  }

  setLocal(lx,ly,lz,id){
    const k=this.key(lx,ly,lz);
    if (id==null){
      if (this.blocks.has(k)){
        this.blocks.delete(k);
        this.dirty = true;
      }
      return;
    }
    const prev = this.blocks.get(k);
    if (prev !== id){
      this.blocks.set(k,id);
      this.dirty = true;
    }
  }

  getLocal(lx,ly,lz){
    return this.blocks.get(this.key(lx,ly,lz));
  }

  loadFromList(list){
    this.blocks.clear();
    for (const it of list){
      if (!it || it.length < 4) continue;
      const lx = it[0]|0, ly = it[1]|0, lz = it[2]|0;
      const id = String(it[3]);
      this.blocks.set(this.key(lx,ly,lz), id);
    }
    this.dirty = false;
  }

  toList(){
    const out = [];
    for (const [k,id] of this.blocks){
      const [lx,ly,lz] = k.split(',').map(Number);
      out.push([lx,ly,lz,id]);
    }
    return out;
  }

  /**
   * Rebuild mesh using greedy meshing (face culling + quad merging).
   * @param {Function} getBlockWorld - (wx,wy,wz) => id|null (may look in neighbor chunks)
   * @param {Function} isOpaque - (id) => boolean
   */
  rebuild({ getBlockWorld, isOpaque }){
    for(const m of this._meshes) this.group.remove(m);
    this._meshes.length = 0;

    const S = this.size;
    const H = this.height;
    const ox = this.cx * S;
    const oz = this.cz * S;

    const getIdLocal = (lx,ly,lz)=>{
      if (ly < 0 || ly >= H) return null;
      if (lx < 0 || lx >= S || lz < 0 || lz >= S){
        // outside chunk bounds -> query world
        return getBlockWorld(ox + lx, ly, oz + lz);
      }
      // inside -> use our map for speed
      return this.getLocal(lx,ly,lz) ?? null;
    };

    const geos = buildGreedyMeshes({
      getId: getIdLocal,
      isOpaque,
      dims: { sx:S, sy:H, sz:S },
      origin: { ox: ox, oy: 0, oz: oz }
    });

    for (const [id, geo] of geos.entries()){
      const def = this.registry.get(id);
      if (!def) continue;
      const mesh = new THREE.Mesh(geo, def.mat);
      mesh.userData.blockId = id;
      this.group.add(mesh);
      this._meshes.push(mesh);
    }
  }
}

exports.Chunk = Chunk;

  });
  define('js/world/WorldStorage.js', function(module, exports, require){
class WorldStorage {
  constructor({ worldId='default', seed=1, namespace='minicraft_save_v2' } = {}){
    this.worldId = String(worldId || 'default');
    this.seed = (seed|0) || 1;
    this.namespace = namespace;

    this.prefix = `${this.namespace}:world=${this.worldId}:chunk=`;
    this.stateKey = `${this.namespace}:world=${this.worldId}:state`;
  }

  key(cx,cz){
    return this.prefix + cx + ',' + cz;
  }

  save(cx,cz,data){
    try{
      localStorage.setItem(this.key(cx,cz), JSON.stringify(data));
    }catch(e){
      console.warn('WorldStorage.save failed', e);
    }
  }

  load(cx,cz){
    try{
      const raw = localStorage.getItem(this.key(cx,cz));
      return raw ? JSON.parse(raw) : null;
    }catch(e){
      console.warn('WorldStorage.load failed', e);
      return null;
    }
  }

  saveState(state){
    try{
      localStorage.setItem(this.stateKey, JSON.stringify(state));
    }catch(e){
      console.warn('WorldStorage.saveState failed', e);
    }
  }

  loadState(){
    try{
      const raw = localStorage.getItem(this.stateKey);
      return raw ? JSON.parse(raw) : null;
    }catch(e){
      console.warn('WorldStorage.loadState failed', e);
      return null;
    }
  }

  clearAll(){
    try{
      const toDel = [];
      for(let i=0;i<localStorage.length;i++){
        const k = localStorage.key(i);
        if (k && (k.startsWith(this.prefix) || k === this.stateKey)) toDel.push(k);
      }
      for(const k of toDel) localStorage.removeItem(k);
    }catch(e){
      console.warn('WorldStorage.clearAll failed', e);
    }
  }
}

exports.WorldStorage = WorldStorage;

  });
  define('js/world/meshing/GreedyMesher.js', function(module, exports, require){
const THREE = require('three');
/**
 * Greedy meshing for voxel chunks (face culling + quad merging).
 * Based on the classic greedy meshing approach (mask sweep per axis).
 *
 * Inputs:
 * - getId(x,y,z): returns block id (string) or null
 * - isOpaque(id): boolean (default true unless explicitly false)
 * - dims: { sx, sy, sz }
 * - origin: { ox, oy, oz } where block centers are integers; voxel corners are offset by -0.5
 *
 * Output: Map<blockId, { positions, normals, uvs, indices }>
 */
function buildGreedyMeshes({ getId, isOpaque, dims, origin }){
  const sx = dims.sx, sy = dims.sy, sz = dims.sz;
  const { ox, oy, oz } = origin;

  const buffers = new Map(); // id -> {pos, nor, uv, idx, vcount}

  function bufFor(id){
    if (!buffers.has(id)){
      buffers.set(id, { pos:[], nor:[], uv:[], idx:[], vcount:0 });
    }
    return buffers.get(id);
  }

  function opaqueOf(id){
    if (!id) return false;
    return isOpaque(id);
  }

  // Face render rule:
  // - If A exists and B does not -> render A face
  // - If both exist:
  //   - if both opaque -> cull
  //   - if same id and NOT opaque (transparent) -> cull internal transparent faces
  //   - else render (opaque adjacent to transparent etc.)
  function renderFace(a,b){
    if (!a) return false;
    if (!b) return true;
    const ao = opaqueOf(a);
    const bo = opaqueOf(b);
    if (ao && bo) return false;
    if (!ao && !bo && a === b) return false;
    return true;
  }

  // dims per axis
  const dim = [sx, sy, sz];

  // Sweep axes
  for (let d=0; d<3; d++){
    const u = (d+1)%3;
    const v = (d+2)%3;

    const q = [0,0,0];
    q[d] = 1;

    const x = [0,0,0];

    const mask = new Array(dim[u]*dim[v]);

    // i is slice index along d, from -1..dim[d]-1
    for (x[d] = -1; x[d] < dim[d]; x[d]++){
      // Build mask for this slice
      let n = 0;
      for (x[v]=0; x[v] < dim[v]; x[v]++){
        for (x[u]=0; x[u] < dim[u]; x[u]++){
          const ax = x[0], ay = x[1], az = x[2];
          const bx = ax + q[0], by = ay + q[1], bz = az + q[2];

          const a = getId(ax,ay,az);
          const b = getId(bx,by,bz);

          if (renderFace(a,b)){
            mask[n] = a;           // +d face of a
          } else if (renderFace(b,a)){
            mask[n] = '-' + b;     // -d face of b
          } else {
            mask[n] = null;
          }
          n++;
        }
      }

      // Greedy merge rectangles in mask
      n = 0;
      for (let j=0; j<dim[v]; j++){
        for (let i=0; i<dim[u]; ){
          const m = mask[n];
          if (!m){
            i++; n++;
            continue;
          }

          // width
          let w = 1;
          while (i+w < dim[u] && mask[n+w] === m) w++;

          // height
          let h = 1;
          outer: for (; j+h < dim[v]; h++){
            for (let k=0; k<w; k++){
              if (mask[n + k + h*dim[u]] !== m) break outer;
            }
          }

          // emit quad
          x[u] = i;
          x[v] = j;

          const neg = (m[0] === '-');
          const id = neg ? m.slice(1) : m;

          // base corner in voxel grid coordinates
          const base = [x[0], x[1], x[2]];
          // plane coordinate
          base[d] = x[d] + 1; // FIX: plane between a(x[d]) and b(x[d]+1) for both + and - faces

          const du = [0,0,0]; du[u] = w;
          const dv = [0,0,0]; dv[v] = h;

          // Convert voxel corner coord -> world coord (block centers are integers)
          function cornerToWorld(c){
            return [
              (ox + c[0] - 0.5),
              (oy + c[1] - 0.5),
              (oz + c[2] - 0.5),
            ];
          }

          let p0, p1, p2, p3;
          let normal = [0,0,0];
          normal[d] = neg ? -1 : 1;

          if (!neg){
            // +d
            p0 = cornerToWorld([base[0], base[1], base[2]]);
            p1 = cornerToWorld([base[0]+du[0], base[1]+du[1], base[2]+du[2]]);
            p2 = cornerToWorld([base[0]+du[0]+dv[0], base[1]+du[1]+dv[1], base[2]+du[2]+dv[2]]);
            p3 = cornerToWorld([base[0]+dv[0], base[1]+dv[1], base[2]+dv[2]]);
          } else {
            // -d (flip winding)
            p0 = cornerToWorld([base[0], base[1], base[2]]);
            p1 = cornerToWorld([base[0]+dv[0], base[1]+dv[1], base[2]+dv[2]]);
            p2 = cornerToWorld([base[0]+du[0]+dv[0], base[1]+du[1]+dv[1], base[2]+du[2]+dv[2]]);
            p3 = cornerToWorld([base[0]+du[0], base[1]+du[1], base[2]+du[2]]);
          }

          // UVs anchored to world grid so greedy merges don't "shift" textures
          const axisCoord = (axis, c)=> (axis===0 ? (ox + c[0]) : (axis===1 ? (oy + c[1]) : (oz + c[2])));

          const c0 = [base[0], base[1], base[2]];
          const c1 = neg
            ? [base[0]+dv[0], base[1]+dv[1], base[2]+dv[2]]
            : [base[0]+du[0], base[1]+du[1], base[2]+du[2]];
          const c2 = [base[0]+du[0]+dv[0], base[1]+du[1]+dv[1], base[2]+du[2]+dv[2]];
          const c3 = neg
            ? [base[0]+du[0], base[1]+du[1], base[2]+du[2]]
            : [base[0]+dv[0], base[1]+dv[1], base[2]+dv[2]];

          const uv0 = [axisCoord(u,c0), axisCoord(v,c0)];
          const uv1 = [axisCoord(u,c1), axisCoord(v,c1)];
          const uv2 = [axisCoord(u,c2), axisCoord(v,c2)];
          const uv3 = [axisCoord(u,c3), axisCoord(v,c3)];

          const b = bufFor(id);
          const vc = b.vcount;

          b.pos.push(...p0, ...p1, ...p2, ...p3);
          b.nor.push(...normal, ...normal, ...normal, ...normal);
          b.uv.push(...uv0, ...uv1, ...uv2, ...uv3);

          b.idx.push(vc+0, vc+1, vc+2, vc+0, vc+2, vc+3);
          b.vcount += 4;

          // clear mask area
          for (let jj=0; jj<h; jj++){
            for (let ii=0; ii<w; ii++){
              mask[n + ii + jj*dim[u]] = null;
            }
          }

          i += w;
          n += w;
        }
      }
    }
  }

  // Build THREE geometries per id
  const out = new Map();
  for (const [id, b] of buffers.entries()){
    if (b.vcount === 0) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    geo.setIndex(b.idx);
    geo.computeBoundingSphere();
    out.set(id, geo);
  }

  return out;
}

exports.buildGreedyMeshes = buildGreedyMeshes;

  });
  define('js/player/Player.js', function(module, exports, require){
const THREE = require('three');
const { clamp } = require('js/utils/math.js');
class Player {
  constructor({ camera, onLandImpact=null }){
    this.camera = camera;

    this.pos = new THREE.Vector3(0, 18, 10);
    this.vel = new THREE.Vector3(0, 0, 0);

    this.yaw = 0;
    this.pitch = 0;

    this.canJump = false;
    this.lookSens = 0.005;

    this.onLandImpact = onLandImpact;
    this._wasCanJump = false;
    this._lastVy = 0;

    this.updateCamera();
  }

  updateCamera(){
    this.camera.position.copy(this.pos);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  }

  look(dx,dy){
    this.yaw   -= dx * this.lookSens;
    this.pitch -= dy * this.lookSens;
    this.pitch = clamp(this.pitch, -1.35, 1.35);
    this.updateCamera();
  }

  approxGroundCheck(world){
    const x = Math.floor(this.pos.x);
    const y = Math.floor(this.pos.y - 2);
    const z = Math.floor(this.pos.z);
    return !!world.getBlock(x,y,z);
  }

  move(moveX, moveY, dt, world){
    const forward = new THREE.Vector3(0,0,-1).applyAxisAngle(new THREE.Vector3(0,1,0), this.yaw);
    const right   = new THREE.Vector3(1,0,0).applyAxisAngle(new THREE.Vector3(0,1,0), this.yaw);

    const speed = 8.8;

    this.vel.x -= this.vel.x * 10.0 * dt;
    this.vel.z -= this.vel.z * 10.0 * dt;

    this.vel.x += (forward.x * moveY + right.x * moveX) * speed * dt * 10;
    this.vel.z += (forward.z * moveY + right.z * moveX) * speed * dt * 10;

    const prevX = this.pos.x;
    const prevZ = this.pos.z;

    this.pos.x += this.vel.x * dt;
    this.collideHorizontalX(prevX, world);

    this.pos.z += this.vel.z * dt;
    this.collideHorizontalZ(prevZ, world);

    // canJump updated by applyGravity() collision
    this.updateCamera();
  }

collideHorizontalX(prevX, world){
  const EYE = 1.62;
  const R = 0.28;
  const H = 1.72; // body height from feet
  const feetY = this.pos.y - EYE;
  const yA = Math.floor(feetY + 0.10);
  const yB = Math.floor(feetY + H - 0.10);

  const z0 = Math.floor(this.pos.z - R);
  const z1 = Math.floor(this.pos.z + R);

  // moving +X
  if (this.pos.x > prevX){
    const edge = this.pos.x + R;
    const bx = Math.floor(edge);
    const x = bx;
    if (world.getBlock(x, yA, z0) || world.getBlock(x, yA, z1) || world.getBlock(x, yB, z0) || world.getBlock(x, yB, z1)){
      this.pos.x = bx - R - 0.001;
      this.vel.x = 0;
    }
  }
  // moving -X
  if (this.pos.x < prevX){
    const edge = this.pos.x - R;
    const bx = Math.floor(edge);
    const x = bx;
    if (world.getBlock(x, yA, z0) || world.getBlock(x, yA, z1) || world.getBlock(x, yB, z0) || world.getBlock(x, yB, z1)){
      this.pos.x = (bx + 1) + R + 0.001;
      this.vel.x = 0;
    }
  }
  }


collideHorizontalZ(prevZ, world){
  const EYE = 1.62;
  const R = 0.28;
  const H = 1.72;
  const feetY = this.pos.y - EYE;
  const yA = Math.floor(feetY + 0.10);
  const yB = Math.floor(feetY + H - 0.10);

  const x0 = Math.floor(this.pos.x - R);
  const x1 = Math.floor(this.pos.x + R);

  // moving +Z
  if (this.pos.z > prevZ){
    const edge = this.pos.z + R;
    const bz = Math.floor(edge);
    const z = bz;
    if (world.getBlock(x0, yA, z) || world.getBlock(x1, yA, z) || world.getBlock(x0, yB, z) || world.getBlock(x1, yB, z)){
      this.pos.z = bz - R - 0.001;
      this.vel.z = 0;
    }
  }
  // moving -Z
  if (this.pos.z < prevZ){
    const edge = this.pos.z - R;
    const bz = Math.floor(edge);
    const z = bz;
    if (world.getBlock(x0, yA, z) || world.getBlock(x1, yA, z) || world.getBlock(x0, yB, z) || world.getBlock(x1, yB, z)){
      this.pos.z = (bz + 1) + R + 0.001;
      this.vel.z = 0;
    }
  }
}


  applyGravity(dt, world){
    // store previous for fall impact detection
    this._lastVy = this.vel.y;
    this._wasCanJump = this.canJump;

    // gravity integrate
    this.vel.y -= 18.0 * dt;
    this.pos.y += this.vel.y * dt;

    // simple capsule-ish ground collision (camera pos + eye height)
    const EYE = 1.62;
    const R = 0.28;
    const feetY = this.pos.y - EYE;

    const by = Math.floor(feetY - 0.02); // block under feet
    let bestTop = -Infinity;
    let hit = false;

    const sx = [ -R, R ];
    const sz = [ -R, R ];
    for (let ix=0; ix<sx.length; ix++){
      for (let iz=0; iz<sz.length; iz++){
        const x = Math.floor(this.pos.x + sx[ix]);
        const z = Math.floor(this.pos.z + sz[iz]);
        if (world.getBlock(x, by, z)){
          hit = true;
          bestTop = Math.max(bestTop, by + 1);
        }
      }
    }

    if (hit && feetY < bestTop){
      // snap onto surface
      this.pos.y = bestTop + EYE;
      this.vel.y = 0;
      this.canJump = true;

      // fall damage callback (impact based on pre-snap vertical velocity)
      if (!this._wasCanJump && this.onLandImpact && this._lastVy < -9){
        this.onLandImpact(-this._lastVy);
      }
    } else {
      this.canJump = false;
    }

    if (this.pos.y < -40){
      this.pos.set(0,18,10);
      this.vel.set(0,0,0);
      this.yaw = 0; this.pitch = 0;
    }
    this.updateCamera();
  }


  jump(){
    if (!this.canJump) return;
    this.vel.y = 6.6;
    this.canJump = false;
  }
}

exports.Player = Player;

  });
  define('js/player/Interaction.js', function(module, exports, require){
const THREE = require('three');
const { CrackOverlay } = require('js/ui/CrackOverlay.js');
const { isPlaceable, getItemDef } = require('js/systems/ItemDefinitions.js');
class PlayerInteraction {
  constructor({ camera, world, registry, inventory, equipment, loot, audio, crackMaterials }){
    this.camera = camera;
    this.world = world;
    this.registry = registry;
    this.inventory = inventory;
    this.equipment = equipment;
    this.loot = loot;
    this.audio = audio;

    this.raycaster = new THREE.Raycaster();
    this.center = new THREE.Vector2(0,0);

    this.ghostOK = new THREE.MeshBasicMaterial({ color: 0x7cff7c, transparent:true, opacity:.25, depthTest:false });
    this.ghostBad = new THREE.MeshBasicMaterial({ color: 0xff6f6f, transparent:true, opacity:.25, depthTest:false });

    this.ghost = new THREE.Mesh(new THREE.BoxGeometry(1.01,1.01,1.01), this.ghostOK);
    this.ghost.visible = false;
    this.world.scene.add(this.ghost);

    this.crack = new CrackOverlay({ scene: this.world.scene, materials: crackMaterials });

    this.breakState = { held:false, target:null, t:0, stage:0, timeNeed:0.45 };
  }

  /**
   * Voxel-accurate raycast (3D DDA) so interaction never depends on mesh/greedy-winding.
   * This fixes the "break/place random block" issue which can look like x-ray/holes.
   * Returns: { x,y,z, id, normal:{x,y,z} } or null.
   */
  voxelHit(maxDist=7){
    const origin = new THREE.Vector3();
    const dir = new THREE.Vector3();
    this.camera.getWorldPosition(origin);
    this.camera.getWorldDirection(dir);
    dir.normalize();

    // Blocks are centered at integers and span [i-0.5, i+0.5).
    // So voxel index = floor(pos + 0.5).
    let x = Math.floor(origin.x + 0.5);
    let y = Math.floor(origin.y + 0.5);
    let z = Math.floor(origin.z + 0.5);

    const stepX = dir.x > 0 ? 1 : -1;
    const stepY = dir.y > 0 ? 1 : -1;
    const stepZ = dir.z > 0 ? 1 : -1;

    const invX = (dir.x === 0) ? Infinity : Math.abs(1 / dir.x);
    const invY = (dir.y === 0) ? Infinity : Math.abs(1 / dir.y);
    const invZ = (dir.z === 0) ? Infinity : Math.abs(1 / dir.z);

    const nextBoundaryX = x + (stepX > 0 ? 0.5 : -0.5);
    const nextBoundaryY = y + (stepY > 0 ? 0.5 : -0.5);
    const nextBoundaryZ = z + (stepZ > 0 ? 0.5 : -0.5);

    let tMaxX = (dir.x === 0) ? Infinity : (nextBoundaryX - origin.x) / dir.x;
    let tMaxY = (dir.y === 0) ? Infinity : (nextBoundaryY - origin.y) / dir.y;
    let tMaxZ = (dir.z === 0) ? Infinity : (nextBoundaryZ - origin.z) / dir.z;

    const normal = new THREE.Vector3(0,0,0);
    let t = 0;

    // hard cap to prevent infinite loops
    const MAX_STEPS = 512;
    for (let i=0; i<MAX_STEPS; i++){
      const id = this.world.getBlock(x,y,z);
      if (id){
        return { x, y, z, id, normal: { x: normal.x, y: normal.y, z: normal.z }, t };
      }

      // advance to next voxel boundary
      if (tMaxX < tMaxY && tMaxX < tMaxZ){
        x += stepX;
        t = tMaxX;
        tMaxX += invX;
        normal.set(-stepX, 0, 0);
      } else if (tMaxY < tMaxZ){
        y += stepY;
        t = tMaxY;
        tMaxY += invY;
        normal.set(0, -stepY, 0);
      } else {
        z += stepZ;
        t = tMaxZ;
        tMaxZ += invZ;
        normal.set(0, 0, -stepZ);
      }

      if (t > maxDist) break;
    }
    return null;
  }

  update({ player, input, dt }){
    const hit = this.voxelHit(7);

    if (hit){
      const bp = { x: hit.x, y: hit.y, z: hit.z };
      const blockId = hit.id;

      // placing: the adjacent block on the hit normal side
      const pp = {
        x: bp.x + (hit.normal?.x ?? 0),
        y: bp.y + (hit.normal?.y ?? 0),
        z: bp.z + (hit.normal?.z ?? 0),
      };

      const ok = this.world.canPlaceAt(player, pp.x, pp.y, pp.z);
      this.ghost.visible = true;
      this.ghost.material = ok ? this.ghostOK : this.ghostBad;
      this.ghost.position.set(pp.x, pp.y, pp.z);

        // place
        if (input.wantPlace){
          input.wantPlace = false;
          const held = this.inventory.getSelectedItem();
          if (!held || !held.placeable){
            this.audio.err(); return;
          }
          const def = getItemDef(held.id);
          const placeId = def?.placeAs ?? held.id;
          if (!isPlaceable(held.id) || !this.registry.has(placeId)){
            this.audio.err(); return;
          }

          if (ok){
            this.world.setBlock(pp.x, pp.y, pp.z, placeId);
            this.inventory.consumeSelected(1);
            this.audio.place();
          } else {
            this.audio.err();
          }
        }

        // break
        this.breakState.held = input.breakHeld;
        if (this.breakState.held){
          const same = this.breakState.target
            && this.breakState.target.x===bp.x && this.breakState.target.y===bp.y && this.breakState.target.z===bp.z;

          if (!same){
            const block = this.registry.get(blockId);
            const toolMult = this.equipment.getBreakMultiplier(blockId);
            const timeNeed = (block?.breakTime ?? 0.45) / toolMult;

            this.breakState.target = { x:bp.x, y:bp.y, z:bp.z, id:blockId };
            this.breakState.t = 0;
            this.breakState.timeNeed = timeNeed;
            this.breakState.stage = 0;

            this.crack.setTarget(bp.x, bp.y, bp.z);
            this.crack.setStage(0);
            this.crack.show();
          } else {
            this.breakState.t += dt;

            const prog = Math.max(0, Math.min(0.999, this.breakState.t / this.breakState.timeNeed));
            const stage = Math.max(0, Math.min(9, Math.floor(prog * 10)));

            if (stage !== this.breakState.stage){
              this.breakState.stage = stage;
              this.crack.setStage(stage);
            }

            if (this.breakState.t >= this.breakState.timeNeed){
              this.world.setBlock(bp.x, bp.y, bp.z, null);

              const drops = this.loot?.getDrops(blockId) ?? [{id:blockId,count:1}];
              for (const d of drops){
                this.inventory.tryAdd(d.id, d.count);
              }

              this.equipment.damageTool({ blockId, amount: 1 });
              this.audio.break();

              this.crack.hide();
              this.breakState.target = null;
              this.breakState.t = 0;
              this.breakState.stage = 0;
            }
          }
        } else {
          this.breakState.target = null;
          this.breakState.t = 0;
          this.breakState.stage = 0;
          this.crack.hide();
        }

      return; // done with valid hit
    }

    // no valid block hit
    this.ghost.visible = false;
    input.wantPlace = false;
    this.breakState.target = null;
    this.breakState.t = 0;
    this.breakState.stage = 0;
    this.crack.hide();
  }
}

exports.PlayerInteraction = PlayerInteraction;

  });
  define('js/systems/InventorySystem.js', function(module, exports, require){
const { getItemDef, isTool, isPlaceable, stackLimit, defaultDurability } = require('js/systems/ItemDefinitions.js');
class InventorySystem {
  constructor({ registry, iconURL, starter='empty' } = {}){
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

    // starter inventory
    if (starter === 'demo'){
      const starters = ['grass','dirt','stone','wood','plank','sand','brick','glass','obs'];
      for(let i=0;i<9;i++) this.setSlot(i, starters[i], i===3 ? 12 : 24);
    }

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

exports.InventorySystem = InventorySystem;

  });
  define('js/systems/CraftingSystem.js', function(module, exports, require){
const { isTool } = require('js/systems/ItemDefinitions.js');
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
class CraftingSystem {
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

exports.CraftingSystem = CraftingSystem;

  });
  define('js/systems/EquipmentSystem.js', function(module, exports, require){
const { getItemDef, isTool } = require('js/systems/ItemDefinitions.js');
const CAT = {
  STONE: new Set(['stone','obs','brick','coal_ore','iron_ore','diamond_ore']),
  WOOD:  new Set(['wood','plank','table']),
  DIRT:  new Set(['dirt','grass','sand']),
  LEAF:  new Set(['leaves'])
};
class EquipmentSystem {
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

exports.EquipmentSystem = EquipmentSystem;

  });
  define('js/systems/AdminCommands.js', function(module, exports, require){
class AdminCommands {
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

exports.AdminCommands = AdminCommands;

  });
  define('js/systems/AudioSystem.js', function(module, exports, require){
class AudioSystem {
  constructor(){
    this.audioCtx = null;
    window.addEventListener('pointerdown', ()=>this.ensure(), { once:true });
  }

  ensure(){
    if (!this.audioCtx) this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
  }

  beep({type='sine', freq=220, dur=0.05, gain=0.05, detune=0}={}){
    if (!this.audioCtx) return;
    const o = this.audioCtx.createOscillator();
    const g = this.audioCtx.createGain();
    o.type = type; o.frequency.value = freq; o.detune.value = detune;
    g.gain.value = gain;
    o.connect(g); g.connect(this.audioCtx.destination);
    const t = this.audioCtx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur + 0.02);
  }

  noiseClick({dur=0.04, gain=0.03}={}){
    if (!this.audioCtx) return;
    const bufferSize = Math.floor(this.audioCtx.sampleRate * dur);
    const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i=0;i<bufferSize;i++){
      data[i] = (Math.random()*2-1) * (1 - i/bufferSize);
    }
    const src = this.audioCtx.createBufferSource();
    const g = this.audioCtx.createGain();
    g.gain.value = gain;
    src.buffer = buffer;
    src.connect(g); g.connect(this.audioCtx.destination);
    src.start();
  }

  place(){ this.ensure(); this.noiseClick({dur:0.03,gain:0.035}); this.beep({type:'square',freq:220,dur:0.03,gain:0.03}); }
  break(){ this.ensure(); this.noiseClick({dur:0.06,gain:0.04}); this.beep({type:'sawtooth',freq:140,dur:0.05,gain:0.03}); }
  ui(){ this.ensure(); this.beep({type:'square',freq:440,dur:0.03,gain:0.02}); }
  err(){ this.ensure(); this.beep({type:'square',freq:120,dur:0.06,gain:0.02}); }
}

exports.AudioSystem = AudioSystem;

  });
  define('js/systems/ItemDefinitions.js', function(module, exports, require){
/**
 * Item definitions (not all items are placeable blocks).
 * - id: unique item id
 * - kind: 'block' | 'tool' | 'material'
 * - placeAs: if kind=block, the block id to place (usually same as id)
 * - iconKey: key used by UI to find iconURL from TextureFactory
 * - maxStack: stack limit (tools are 1)
 * - durability: for tools
 * - toolType: 'pickaxe' | 'axe' | 'shovel' | 'sword'
 */
const ITEMS = {
  // Blocks (placeable)
  grass:  { id:'grass',  kind:'block', placeAs:'grass',  iconKey:'grass',  maxStack:64 },
  dirt:   { id:'dirt',   kind:'block', placeAs:'dirt',   iconKey:'dirt',   maxStack:64 },
  stone:  { id:'stone',  kind:'block', placeAs:'stone',  iconKey:'stone',  maxStack:64 },
  coal_ore:{ id:'coal_ore', kind:'block', placeAs:'coal_ore', iconKey:'coal_ore', maxStack:64 },
  iron_ore:{ id:'iron_ore', kind:'block', placeAs:'iron_ore', iconKey:'iron_ore', maxStack:64 },
  diamond_ore:{ id:'diamond_ore', kind:'block', placeAs:'diamond_ore', iconKey:'diamond_ore', maxStack:64 },
  sand:   { id:'sand',   kind:'block', placeAs:'sand',   iconKey:'sand',   maxStack:64 },
  plank:  { id:'plank',  kind:'block', placeAs:'plank',  iconKey:'plank',  maxStack:64 },
  wood:   { id:'wood',   kind:'block', placeAs:'wood',   iconKey:'wood',   maxStack:64 },
  leaves: { id:'leaves', kind:'block', placeAs:'leaves', iconKey:'leaves', maxStack:64 },
  brick:  { id:'brick',  kind:'block', placeAs:'brick',  iconKey:'brick',  maxStack:64 },
  obs:    { id:'obs',    kind:'block', placeAs:'obs',    iconKey:'obs',    maxStack:64 },
  glass:  { id:'glass',  kind:'block', placeAs:'glass',  iconKey:'glass',  maxStack:64 },

  // Craft table (placeable)
  table:  { id:'table',  kind:'block', placeAs:'table',  iconKey:'table',  maxStack:64 },
  // Furnace (placeable)
  furnace:{ id:'furnace',kind:'block', placeAs:'furnace',iconKey:'furnace',maxStack:64 },

  // Materials
  stick:  { id:'stick',  kind:'material', iconKey:'stick', maxStack:64 },
  apple:  { id:'apple', kind:'material', iconKey:'apple', maxStack:64, edible:true, food:4, heal:0 },
  coal:  { id:'coal',  kind:'material', iconKey:'coal', maxStack:64 },
  charcoal:{ id:'charcoal', kind:'material', iconKey:'charcoal', maxStack:64 },
  iron_ingot:{ id:'iron_ingot', kind:'material', iconKey:'iron_ingot', maxStack:64 },
  diamond:{ id:'diamond', kind:'material', iconKey:'diamond', maxStack:64 },

  // Tools (non-stackable, durability)
  // Wood tier
  pickaxe:{ id:'pickaxe', kind:'tool', iconKey:'pickaxe', maxStack:1, durability:90,  toolType:'pickaxe', tier:'wood' },
  axe:    { id:'axe',     kind:'tool', iconKey:'axe',     maxStack:1, durability:80,  toolType:'axe',     tier:'wood' },
  shovel: { id:'shovel',  kind:'tool', iconKey:'shovel',  maxStack:1, durability:70,  toolType:'shovel',  tier:'wood' },
  sword:  { id:'sword',   kind:'tool', iconKey:'sword',   maxStack:1, durability:60,  toolType:'sword',   tier:'wood' },

  // Stone tier
  stone_pickaxe:{ id:'stone_pickaxe', kind:'tool', iconKey:'stone_pickaxe', maxStack:1, durability:131, toolType:'pickaxe', tier:'stone' },
  stone_axe:    { id:'stone_axe',     kind:'tool', iconKey:'stone_axe',     maxStack:1, durability:131, toolType:'axe',     tier:'stone' },
  stone_shovel: { id:'stone_shovel',  kind:'tool', iconKey:'stone_shovel',  maxStack:1, durability:131, toolType:'shovel',  tier:'stone' },
  stone_sword:  { id:'stone_sword',   kind:'tool', iconKey:'stone_sword',   maxStack:1, durability:131, toolType:'sword',   tier:'stone' },

  // Iron tier
  iron_pickaxe:{ id:'iron_pickaxe', kind:'tool', iconKey:'iron_pickaxe', maxStack:1, durability:250, toolType:'pickaxe', tier:'iron' },
  iron_axe:    { id:'iron_axe',     kind:'tool', iconKey:'iron_axe',     maxStack:1, durability:250, toolType:'axe',     tier:'iron' },
  iron_shovel: { id:'iron_shovel',  kind:'tool', iconKey:'iron_shovel',  maxStack:1, durability:250, toolType:'shovel',  tier:'iron' },
  iron_sword:  { id:'iron_sword',   kind:'tool', iconKey:'iron_sword',   maxStack:1, durability:250, toolType:'sword',   tier:'iron' },

  // Diamond tier (scaled-down durability)
  diamond_pickaxe:{ id:'diamond_pickaxe', kind:'tool', iconKey:'diamond_pickaxe', maxStack:1, durability:450, toolType:'pickaxe', tier:'diamond' },
  diamond_axe:    { id:'diamond_axe',     kind:'tool', iconKey:'diamond_axe',     maxStack:1, durability:450, toolType:'axe',     tier:'diamond' },
  diamond_shovel: { id:'diamond_shovel',  kind:'tool', iconKey:'diamond_shovel',  maxStack:1, durability:450, toolType:'shovel',  tier:'diamond' },
  diamond_sword:  { id:'diamond_sword',   kind:'tool', iconKey:'diamond_sword',   maxStack:1, durability:450, toolType:'sword',   tier:'diamond' },
};
function getItemDef(id){
  return ITEMS[id] ?? null;
}
function isTool(id){
  const d = getItemDef(id);
  return d?.kind === 'tool';
}
function isPlaceable(id){
  const d = getItemDef(id);
  return d?.kind === 'block';
}
function stackLimit(id){
  const d = getItemDef(id);
  return d?.maxStack ?? 64;
}
function defaultDurability(id){
  const d = getItemDef(id);
  return d?.durability ?? null;
}

exports.getItemDef = getItemDef;
exports.isTool = isTool;
exports.isPlaceable = isPlaceable;
exports.stackLimit = stackLimit;
exports.defaultDurability = defaultDurability;
exports.ITEMS = ITEMS;

  });
  define('js/systems/LootSystem.js', function(module, exports, require){
/**
 * Loot rules (very small demo ruleset).
 * Returns an array of drops: [{id, count}, ...]
 *
 * Notes:
 * - Minecraft-like: grass drops dirt (unless silk touch), we do that.
 * - Leaves sometimes drop sticks.
 */
class LootSystem {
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

exports.LootSystem = LootSystem;

  });
  define('js/systems/TimeOfDay.js', function(module, exports, require){
/**
 * Simple Minecraft-like time-of-day.
 * time: 0..24000 (loop)
 * Minecraft mapping: 0 = sunrise, 6000 = noon, 12000 = sunset, 18000 = midnight
 */
class TimeOfDay {
  constructor({ start=0, dayLengthSeconds=900 } = {}){
    this.time = start; // 0..24000
    this.dayLengthSeconds = Math.max(60, dayLengthSeconds); // safety
    this.speed = 24000 / this.dayLengthSeconds; // ticks per second
  }

  update(dt){
    this.time = (this.time + dt * this.speed) % 24000;
  }

  // -1..1 (sun height)
  sunHeight(){
    const tn = (this.time % 24000) / 24000; // 0..1
    return Math.sin(tn * Math.PI * 2); // 0 sunrise, +1 noon, 0 sunset, -1 midnight
  }

  // 0..1
  daylight(){
    const h = this.sunHeight();
    // keep some light at horizon, clamp at night
    const d = (h + 0.20) / 1.20;
    return Math.max(0, Math.min(1, d));
  }

  duskFactor(){
    const h = this.sunHeight();
    const a = Math.abs(h);
    const d = 1 - Math.min(1, a / 0.35);
    return Math.max(0, d);
  }

  // Returns { sky:{r,g,b}, fog:{r,g,b} } in 0..1
  colors(){
    const day = this.daylight();
    const dusk = this.duskFactor();

    const night = { r: 0.03, g: 0.06, b: 0.12 };
    const noon  = { r: 0.47, g: 0.69, b: 1.00 }; // ~0x78b0ff
    const duskC = { r: 1.00, g: 0.56, b: 0.22 };

    // base blend
    let r = night.r + (noon.r - night.r) * day;
    let g = night.g + (noon.g - night.g) * day;
    let b = night.b + (noon.b - night.b) * day;

    // warm tint around sunrise/sunset (stronger when not full day)
    const warm = dusk * (1 - day) * 0.55;
    r = Math.min(1, r + (duskC.r - r) * warm);
    g = Math.min(1, g + (duskC.g - g) * warm);
    b = Math.min(1, b + (duskC.b - b) * warm);

    // fog is a bit darker
    const fog = {
      r: r*0.92,
      g: g*0.92,
      b: b*0.98
    };

    return { sky:{r,g,b}, fog };
  }

  // Format like 06:00 etc (Minecraft-like)
  clockText(){
    const t = (this.time % 24000);
    const hours = Math.floor((t / 1000 + 6) % 24);
    const minutes = Math.floor(((t % 1000) / 1000) * 60);
    const hh = String(hours).padStart(2,'0');
    const mm = String(minutes).padStart(2,'0');
    return `${hh}:${mm}`;
  }
}

exports.TimeOfDay = TimeOfDay;

  });
  define('js/systems/RecipePackLoader.js', function(module, exports, require){
/**
 * Recipe Pack Loader
 * Loads JSON recipe pack files from /data/recipes.
 *
 * Note:
 * - If you open index.html via file://, many browsers block fetch.
 * - In that case, this loader fails and CraftingSystem keeps built-in fallback recipes.
 */
class RecipePackLoader {
  constructor({ baseUrl = 'data/recipes' } = {}){
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async _fetchJSON(url){
    const map = (typeof window !== 'undefined') ? window.__VCS_BUNDLED_JSON : null;
    const u = String(url);
    const keys = [
      u.replace(/^\.\//,''),
      u.replace(/^\//,''),
    ];
    if (typeof location !== 'undefined') {
      keys.push(u.replace(location.origin,'').replace(/^\/+/,''));
    }
    if (map) {
      for (const k of keys) {
        if (map[k] !== undefined) {
          // defensive clone so runtime can't mutate the source
          const v = map[k];
          if (typeof structuredClone === 'function') return structuredClone(v);
          return JSON.parse(JSON.stringify(v));
        }
      }
    }
    // Fallback to network fetch (works when served via http:// or when browser allows file fetch)
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return await res.json();
  }

  async load(){
    const indexUrl = `${this.baseUrl}/index.json`;
    const idx = await this._fetchJSON(indexUrl);
    const files = Array.isArray(idx?.files) ? idx.files : [];
    const recipes = [];

    for (const f of files){
      const url = `${this.baseUrl}/${f}`;
      const arr = await this._fetchJSON(url);
      if (Array.isArray(arr)){
        for (const r of arr) recipes.push(r);
      }
    }

    return {
      packName: idx?.packName ?? 'unknown',
      version: idx?.version ?? 0,
      recipes
    };
  }
}

exports.RecipePackLoader = RecipePackLoader;

  });
  define('js/systems/FurnaceSystem.js', function(module, exports, require){
/**
 * Furnace / Smelting (per-furnace state, Minecraft-like)
 * - Uses smelting recipe pack (JSON) with embedded fallback.
 */
class FurnaceSystem {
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

exports.FurnaceSystem = FurnaceSystem;

  });
  define('js/systems/SmeltingPackLoader.js', function(module, exports, require){
/**
 * Smelting Pack Loader
 * Loads JSON smelting recipes from /data/smelting.
 *
 * Note: file:// may block fetch in some browsers.
 * We always ship an embedded default smelting pack as fallback.
 */
class SmeltingPackLoader {
  constructor({ baseUrl = 'data/smelting' } = {}){
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async _fetchJSON(url){
    // file:// mode friendly: try bundled JSON first to avoid CORS
    const map = (typeof window !== 'undefined') ? window.__VCS_BUNDLED_JSON : null;
    const u = String(url);
    const keys = [
      u.replace(/^\.\//,''),
      u.replace(/^\//,''),
    ];
    if (typeof location !== 'undefined' && location.origin && location.origin !== 'null') {
      keys.push(u.replace(location.origin,'').replace(/^\/+/,'')); 
    }
    if (map){
      for (const k of keys){
        if (Object.prototype.hasOwnProperty.call(map, k)){
          return map[k];
        }
      }
    }
    // If we are on file://, do not fetch (would spam CORS errors); caller will fall back to embedded pack.
    if (typeof location !== 'undefined' && location.protocol === 'file:'){
      throw new Error('file:// fetch disabled');
    }

    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return await res.json();
  }

  async load(){
    const indexUrl = `${this.baseUrl}/index.json`;
    const idx = await this._fetchJSON(indexUrl);
    const files = Array.isArray(idx?.files) ? idx.files : [];
    const recipes = [];
    for (const f of files){
      const url = `${this.baseUrl}/${f}`;
      const arr = await this._fetchJSON(url);
      if (Array.isArray(arr)) for (const r of arr) recipes.push(r);
    }
    return { packName: idx?.packName ?? 'smelt', version: idx?.version ?? 0, recipes };
  }
}

exports.SmeltingPackLoader = SmeltingPackLoader;

  });
  define('js/systems/StatsSystem.js', function(module, exports, require){
const { clamp } = require('js/utils/math.js');
class StatsSystem{
  constructor(){
    this.maxHp = 20;
    this.maxFood = 20;
    this.hp = this.maxHp;
    this.food = this.maxFood;

    this._foodTick = 0;
    this._regenTick = 0;
    this._starveTick = 0;

    this.dead = false;
  }

  reset(){
    this.hp = this.maxHp;
    this.food = this.maxFood;
    this.dead = false;
    this._foodTick = this._regenTick = this._starveTick = 0;
  }

  damage(amount){
    if (this.dead) return;
    amount = Math.max(0, amount|0);
    if (amount<=0) return;
    this.hp = clamp(this.hp - amount, 0, this.maxHp);
    if (this.hp <= 0) this.dead = true;
  }

  heal(amount){
    if (this.dead) return;
    amount = Math.max(0, amount|0);
    if (amount<=0) return;
    this.hp = clamp(this.hp + amount, 0, this.maxHp);
  }

  addFood(amount){
    if (this.dead) return;
    amount = Math.max(0, amount|0);
    if (amount<=0) return;
    this.food = clamp(this.food + amount, 0, this.maxFood);
  }

  // called each frame
  update(dt, { active=false } = {}){
    if (this.dead) return;

    // Hunger drains slowly; faster while active (moving/mining)
    this._foodTick += dt;
    const base = 40.0;           // seconds per 1 food when idle
    const activeMul = active ? 0.55 : 1.0; // ~ faster drain when active
    const step = base * activeMul;

    while(this._foodTick >= step){
      this._foodTick -= step;
      if (this.food > 0) this.food -= 1;
    }

    // Regen: if food high, heal over time (spends food)
    if (this.food >= 16 && this.hp < this.maxHp){
      this._regenTick += dt;
      if (this._regenTick >= 5.0){
        this._regenTick = 0;
        this.heal(1);
        // spend a bit of food
        if (this.food > 0) this.food -= 1;
      }
    } else {
      this._regenTick = 0;
    }

    // Starvation damage
    if (this.food <= 0){
      this._starveTick += dt;
      if (this._starveTick >= 3.0){
        this._starveTick = 0;
        this.damage(1);
      }
    } else {
      this._starveTick = 0;
    }
  }
}

exports.StatsSystem = StatsSystem;

  });
  define('js/ui/HUD.js', function(module, exports, require){
class HUD {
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

exports.HUD = HUD;

  });
  define('js/ui/InventoryUI.js', function(module, exports, require){
class InventoryUI {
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

exports.InventoryUI = InventoryUI;

  });
  define('js/ui/MobileControls.js', function(module, exports, require){
class MobileControls {
  constructor({ input, audio }){
    this.input = input;
    this.audio = audio;

    this.joystick = document.getElementById('joystick');
    this.knob = document.getElementById('joyKnob');

    this.btnJump = document.getElementById('btnJump');
    this.btnBreak = document.getElementById('btnBreak');
    this.btnPlace = document.getElementById('btnPlace');
    this.btnEat = document.getElementById('btnEat');

    // Joystick state
    this.joy = { active:false, id:null, cx:0, cy:0, dx:0, dy:0 };

    this._wireJoystick();
    this._wireLook();
    this._wireButtons();
    this._pump();
  }

  _setKnob(px,py){
    this.knob.style.transform = `translate(calc(-50% + ${px}px), calc(-50% + ${py}px))`;
  }

  _wireJoystick(){
    this.joystick.addEventListener('pointerdown', (e)=>{
      e.preventDefault();
      this.audio.ensure();
      this.joy.active=true; this.joy.id=e.pointerId;
      const r=this.joystick.getBoundingClientRect();
      this.joy.cx=r.left+r.width/2;
      this.joy.cy=r.top+r.height/2;
      this.joy.dx=0; this.joy.dy=0;
      this._setKnob(0,0);
      this.joystick.setPointerCapture(e.pointerId);
    }, { passive:false });

    this.joystick.addEventListener('pointermove', (e)=>{
      if(!this.joy.active || e.pointerId !== this.joy.id) return;
      e.preventDefault();
      const max=44;
      let dx=e.clientX - this.joy.cx;
      let dy=e.clientY - this.joy.cy;
      const len=Math.hypot(dx,dy);
      if (len>max){ dx=dx/len*max; dy=dy/len*max; }
      this.joy.dx=dx/max;
      this.joy.dy=dy/max;
      this._setKnob(dx,dy);
    }, { passive:false });

    const end=(e)=>{
      if(e.pointerId !== this.joy.id) return;
      this.joy.active=false; this.joy.id=null;
      this.joy.dx=0; this.joy.dy=0;
      this._setKnob(0,0);
    };
    this.joystick.addEventListener('pointerup', end, { passive:false });
    this.joystick.addEventListener('pointercancel', end, { passive:false });
  }

  _wireLook(){
    const look = { active:false, id:null, lastX:0, lastY:0 };

    const start=(e)=>{
      if (e.target.closest('#joystick') || e.target.closest('#buttons')) return;
      if (e.pointerType==='touch' && e.clientX < innerWidth*0.45) return;
      look.active=true; look.id=e.pointerId;
      look.lastX=e.clientX; look.lastY=e.clientY;
    };
    const move=(e)=>{
      if (!look.active || e.pointerId !== look.id) return;
      const dx=e.clientX - look.lastX;
      const dy=e.clientY - look.lastY;
      look.lastX=e.clientX; look.lastY=e.clientY;
      this.input.lookDX += dx;
      this.input.lookDY += dy;
    };
    const end=(e)=>{
      if (e.pointerId !== look.id) return;
      look.active=false; look.id=null;
    };

    window.addEventListener('pointerdown', start, { passive:false });
    window.addEventListener('pointermove', move, { passive:false });
    window.addEventListener('pointerup', end, { passive:false });
    window.addEventListener('pointercancel', end, { passive:false });
  }

  _wireButtons(){
    this.btnJump.addEventListener('click', ()=>{
      this.audio.ensure();
      this.input.wantJump = true;
    });

    this.btnPlace.addEventListener('click', ()=>{
      this.audio.ensure();
      this.input.wantPlace = true;
    });

    if (this.btnEat) this.btnEat.addEventListener('click', ()=>{
      this.audio.ensure();
      this.input.wantEat = true;
    });

    this.btnBreak.addEventListener('pointerdown', (e)=>{
      e.preventDefault();
      this.audio.ensure();
      this.input.breakHeld = true;
    }, { passive:false });

    window.addEventListener('pointerup', ()=>{
      this.input.breakHeld = false;
    });
  }

  _pump(){
    const tick=()=>{
      // joystick dy down positive, we want forward negative
      this.input.moveX = this.joy.dx;
      this.input.moveY = -this.joy.dy;
      requestAnimationFrame(tick);
    };
    tick();
  }
}

exports.MobileControls = MobileControls;

  });
  define('js/ui/ConsoleUI.js', function(module, exports, require){
class ConsoleUI {
  constructor({ admin, audio }){
    this.admin = admin;
    this.audio = audio;

    this.overlay = document.getElementById('consoleOverlay');
    this.logEl = document.getElementById('consoleLog');
    this.inputEl = document.getElementById('consoleInput');
    this.btnClose = document.getElementById('btnCmdClose');
    this.btnSend  = document.getElementById('btnCmdSend');

    this.open=false;

    this.btnClose.addEventListener('click', ()=>this.setOpen(false));
    this.btnSend.addEventListener('click', ()=>this.send());
    this.inputEl.addEventListener('keydown', (e)=>{
      if (e.key==='Enter') this.send();
    });

    this.admin.log = (line)=>this.addLog(line, false);
    this.addLog('Hazır. /help yaz.', true);
  }

  setOpen(v){
    this.open=v;
    this.overlay.style.display = v ? 'grid' : 'none';
    this.overlay.setAttribute('aria-hidden', v ? 'false' : 'true');
    if (v){
      setTimeout(()=>this.inputEl.focus(), 50);
    }
  }

  addLog(text, sys){
    const p=document.createElement('div');
    p.className='logLine'+(sys?' logSys':'');
    p.textContent=text;
    this.logEl.appendChild(p);
    this.logEl.scrollTop=this.logEl.scrollHeight;
  }

  send(){
    const line=this.inputEl.value.trim();
    if(!line) return;
    this.audio.ui();
    this.addLog('> '+line, true);
    this.admin.run(line);
    this.inputEl.value='';
  }
}

exports.ConsoleUI = ConsoleUI;

  });
  define('js/ui/CrackOverlay.js', function(module, exports, require){
const THREE = require('three');
class CrackOverlay {
  constructor({ scene, materials }){
    this.scene = scene;
    this.materials = materials;

    this.mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 1.02, 1.02),
      this.materials[0]
    );
    this.mesh.visible = false;
    this.mesh.renderOrder = 999; // draw late
    this.scene.add(this.mesh);

    this.stage = 0;
    this.target = null;
  }

  setTarget(x,y,z){
    this.target = { x,y,z };
    this.mesh.position.set(x,y,z);
  }

  setStage(stage){
    const s = Math.max(0, Math.min(9, stage|0));
    if (s === this.stage) return;
    this.stage = s;
    this.mesh.material = this.materials[s];
  }

  show(){
    this.mesh.visible = true;
  }

  hide(){
    this.mesh.visible = false;
    this.target = null;
    this.stage = 0;
    this.mesh.material = this.materials[0];
  }
}

exports.CrackOverlay = CrackOverlay;

  });
  define('js/anim/AnimationManager.js', function(module, exports, require){
class AnimationManager {
  constructor(){
    this.t = 0;
  }

  update(dt){
    this.t += dt;
  }

  // simple camera bob output (optional)
  bobAmount(){
    return Math.sin(this.t * 8) * 0.015;
  }
}

exports.AnimationManager = AnimationManager;

  });
  define('js/utils/math.js', function(module, exports, require){
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const lerp  = (a,b,t)=>a+(b-a)*t;

exports.clamp = clamp;
exports.lerp = lerp;

  });
  define('js/utils/noise.js', function(module, exports, require){
// Deterministic 2D hashing + value-noise / fbm (fast, demo quality)
function hash2i(x, z, seed=1){
  // 32-bit mix
  let h = (x | 0) * 374761393 ^ (z | 0) * 668265263 ^ (seed | 0) * 1442695041;
  h = (h ^ (h >>> 13)) | 0;
  h = (h * 1274126177) | 0;
  h = (h ^ (h >>> 16)) | 0;
  return (h >>> 0) / 4294967296; // 0..1
}
function smoothstep(t){
  return t*t*(3 - 2*t);
}
function lerp(a,b,t){ return a + (b-a)*t; }

// Value noise on integer lattice (bilinear + smoothstep)
function valueNoise2(x, z, seed=1){
  const x0 = Math.floor(x), z0 = Math.floor(z);
  const x1 = x0 + 1, z1 = z0 + 1;
  const tx = smoothstep(x - x0);
  const tz = smoothstep(z - z0);

  const a = hash2i(x0, z0, seed);
  const b = hash2i(x1, z0, seed);
  const c = hash2i(x0, z1, seed);
  const d = hash2i(x1, z1, seed);

  const ab = lerp(a,b,tx);
  const cd = lerp(c,d,tx);
  return lerp(ab, cd, tz); // 0..1
}
function fbm2(x, z, seed=1, octaves=4){
  let amp = 1.0, freq = 1.0;
  let sum = 0.0, norm = 0.0;
  for(let i=0;i<octaves;i++){
    sum += valueNoise2(x*freq, z*freq, seed + i*17) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.0;
  }
  return sum / norm; // 0..1
}


// 3D value noise (for caves/ores)
function hash3i(x, y, z, seed=1){
  let h = (x|0) * 374761393 ^ (y|0) * 1103515245 ^ (z|0) * 668265263 ^ (seed|0) * 1442695041;
  h = (h ^ (h >>> 13)) | 0;
  h = (h * 1274126177) | 0;
  h = (h ^ (h >>> 16)) | 0;
  return (h >>> 0) / 4294967296;
}
function valueNoise3(x, y, z, seed=1){
  const x0=Math.floor(x), y0=Math.floor(y), z0=Math.floor(z);
  const x1=x0+1, y1=y0+1, z1=z0+1;
  const tx=smoothstep(x-x0), ty=smoothstep(y-y0), tz=smoothstep(z-z0);

  const c000 = hash3i(x0,y0,z0,seed);
  const c100 = hash3i(x1,y0,z0,seed);
  const c010 = hash3i(x0,y1,z0,seed);
  const c110 = hash3i(x1,y1,z0,seed);
  const c001 = hash3i(x0,y0,z1,seed);
  const c101 = hash3i(x1,y0,z1,seed);
  const c011 = hash3i(x0,y1,z1,seed);
  const c111 = hash3i(x1,y1,z1,seed);

  const x00 = lerp(c000,c100,tx);
  const x10 = lerp(c010,c110,tx);
  const x01 = lerp(c001,c101,tx);
  const x11 = lerp(c011,c111,tx);

  const y0v = lerp(x00,x10,ty);
  const y1v = lerp(x01,x11,ty);

  return lerp(y0v,y1v,tz);
}
function fbm3(x, y, z, seed=1, octaves=4){
  let amp=1.0, freq=1.0;
  let sum=0.0, norm=0.0;
  for(let i=0;i<octaves;i++){
    sum += valueNoise3(x*freq, y*freq, z*freq, seed + i*23) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.0;
  }
  return sum / norm;
}

exports.hash2i = hash2i;
exports.smoothstep = smoothstep;
exports.lerp = lerp;
exports.valueNoise2 = valueNoise2;
exports.fbm2 = fbm2;
exports.hash3i = hash3i;
exports.valueNoise3 = valueNoise3;
exports.fbm3 = fbm3;

  });
  define('js/data/DefaultRecipePack.js', function(module, exports, require){
const DefaultRecipePack = {
  "packName": "default",
  "version": 2,
  "recipes": [
    {
      "size": 2,
      "special": "single_wood_anywhere",
      "output": { "id": "plank", "count": 4 },
      "hint": "Odun → Tahta"
    },
    {
      "size": 2,
      "pattern": ["p.", "p."],
      "key": { "p": "plank" },
      "output": { "id": "stick", "count": 4 },
      "hint": "Tahta dikey → Çubuk"
    },
    {
      "size": 2,
      "pattern": ["pp", "pp"],
      "key": { "p": "plank" },
      "output": { "id": "table", "count": 1 },
      "hint": "2x2 Tahta → Craft Masası"
    },

    {
      "size": 2,
      "pattern": ["ss", "ss"],
      "key": { "s": "stone" },
      "output": { "id": "brick", "count": 4 },
      "hint": "2x2 Taş → 4x Tuğla"
    },

    // --- Wood tools ---
    {
      "size": 3,
      "requiresTable": true,
      "pattern": ["ppp", ".s.", ".s."],
      "key": { "p": "plank", "s": "stick" },
      "output": { "id": "pickaxe", "count": 1 },
      "hint": "Wood Pickaxe"
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": ["pp.", "ps.", ".s."],
      "key": { "p": "plank", "s": "stick" },
      "output": { "id": "axe", "count": 1 },
      "hint": "Wood Axe",
      "mirror": true
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [".p.", ".s.", ".s."],
      "key": { "p": "plank", "s": "stick" },
      "output": { "id": "shovel", "count": 1 },
      "hint": "Wood Shovel"
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [".p.", ".p.", ".s."],
      "key": { "p": "plank", "s": "stick" },
      "output": { "id": "sword", "count": 1 },
      "hint": "Wood Sword"
    },

    // --- Stone tools ---
    {
      "size": 3,
      "requiresTable": true,
      "pattern": ["sss", ".t.", ".t."],
      "key": { "s": "stone", "t": "stick" },
      "output": { "id": "stone_pickaxe", "count": 1 },
      "hint": "Stone Pickaxe"
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": ["ss.", "st.", ".t."],
      "key": { "s": "stone", "t": "stick" },
      "output": { "id": "stone_axe", "count": 1 },
      "hint": "Stone Axe",
      "mirror": true
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [".s.", ".t.", ".t."],
      "key": { "s": "stone", "t": "stick" },
      "output": { "id": "stone_shovel", "count": 1 },
      "hint": "Stone Shovel"
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [".s.", ".s.", ".t."],
      "key": { "s": "stone", "t": "stick" },
      "output": { "id": "stone_sword", "count": 1 },
      "hint": "Stone Sword"
    },

    // --- Iron tools ---
    {
      "size": 3,
      "requiresTable": true,
      "pattern": ["iii", ".t.", ".t."],
      "key": { "i": "iron_ingot", "t": "stick" },
      "output": { "id": "iron_pickaxe", "count": 1 },
      "hint": "Iron Pickaxe"
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": ["ii.", "it.", ".t."],
      "key": { "i": "iron_ingot", "t": "stick" },
      "output": { "id": "iron_axe", "count": 1 },
      "hint": "Iron Axe",
      "mirror": true
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [".i.", ".t.", ".t."],
      "key": { "i": "iron_ingot", "t": "stick" },
      "output": { "id": "iron_shovel", "count": 1 },
      "hint": "Iron Shovel"
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [".i.", ".i.", ".t."],
      "key": { "i": "iron_ingot", "t": "stick" },
      "output": { "id": "iron_sword", "count": 1 },
      "hint": "Iron Sword"
    },

    // --- Diamond tools ---
    {
      "size": 3,
      "requiresTable": true,
      "pattern": ["ddd", ".t.", ".t."],
      "key": { "d": "diamond", "t": "stick" },
      "output": { "id": "diamond_pickaxe", "count": 1 },
      "hint": "Diamond Pickaxe"
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": ["dd.", "dt.", ".t."],
      "key": { "d": "diamond", "t": "stick" },
      "output": { "id": "diamond_axe", "count": 1 },
      "hint": "Diamond Axe",
      "mirror": true
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [".d.", ".t.", ".t."],
      "key": { "d": "diamond", "t": "stick" },
      "output": { "id": "diamond_shovel", "count": 1 },
      "hint": "Diamond Shovel"
    },
    {
      "size": 3,
      "requiresTable": true,
      "pattern": [".d.", ".d.", ".t."],
      "key": { "d": "diamond", "t": "stick" },
      "output": { "id": "diamond_sword", "count": 1 },
      "hint": "Diamond Sword"
    },

    // --- Utilities ---
    {
      "size": 3,
      "requiresTable": true,
      "pattern": ["sss", "s.s", "sss"],
      "key": { "s": "stone" },
      "output": { "id": "furnace", "count": 1 },
      "hint": "Fırın"
    }
  ]
};

exports.DefaultRecipePack = DefaultRecipePack;

  });
  define('js/data/DefaultSmeltingPack.js', function(module, exports, require){
const DefaultSmeltingPack = {
  "packName": "default_smelting",
  "version": 1,
  "recipes": [
    {
      "in": "iron_ore",
      "out": "iron_ingot",
      "outCount": 1,
      "cookTime": 6.0,
      "name": "Demir Eritme"
    },
    {
      "in": "sand",
      "out": "glass",
      "outCount": 1,
      "cookTime": 4.0,
      "name": "Kum → Cam"
    },
    {
      "in": "wood",
      "out": "charcoal",
      "outCount": 1,
      "cookTime": 5.0,
      "name": "Odun → Kömür"
    }
  ]
};

exports.DefaultSmeltingPack = DefaultSmeltingPack;

  });
  require('js/main.js');
})();


/* --- VCS Snapshot Build Info (auto-added) --- */
window.__VCS_BUILD_INFO__ = {"name": "VoxelCraftSimulator", "build_tag": "v32_meshfix_inv_drag", "build_date_local": "2025-12-19 12:45:00", "entrypoints": ["index.html", "bundle.js"], "bundle_sha256": "see MANIFEST.json", "notes": ["Fix: Greedy mesher plane coordinate for -faces (prevents invisible/misaligned faces / 'x-ray' blocks).", "Add: Inventory right-click split/place-one + right-drag distribute (1 item per slot).", "Note: Use MANIFEST.json for exact sha256 verification (bundle.js doesn't store self-hash)."], "localStorage_keys": {"world_list": "minicraft_world_list_v1", "last_world": "minicraft_last_world_v1", "save_prefix": "minicraft_save_v2:world=<id>:..."}};
window.__VCS_DIAG__ = function(){ return window.__VCS_BUILD_INFO__; };
