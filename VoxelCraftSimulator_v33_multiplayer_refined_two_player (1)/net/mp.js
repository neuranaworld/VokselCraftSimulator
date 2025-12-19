// Multiplayer client (Two-Player Refined) for VoxelCraftSimulator v33
// - Does NOT change core game mechanics.
// - Runs only on mp.html (or any page that loads bundle.js + this script).
//
// Works with server protocol v2:
// - Max 2 players per room (host + join)
// - Ordered block events via `seq`
// - Catch-up via `lastSeq`
// - ping/pong RTT display
//
// You can still use query params:
//
//   mp.html?room=ABCD&role=host&name=Baran&seed=12345&mode=survival&cheats=0
//   mp.html?room=ABCD&role=join&name=Rust
//
// If no `room` is provided, a small in-game overlay will ask for Host/Join and Room Code.
//
// Configure server URL by setting:
//   window.__VCS_WS_URL__ = "wss://....";
// or (fallback) by editing DEFAULT_WS below.

(() => {
  "use strict";

  // ========== Config ==========
  const DEFAULT_WS = "wss://YOUR-RENDER-APP.onrender.com"; // <-- replace after deploy
  const LS_WS_KEY = "vcs_mp_ws_url_v1";

  // ========== Helpers ==========
  function sleep(ms){ return new Promise(r => setTimeout(r, ms)); }
  function now(){ return Date.now(); }
  function safeJsonParse(s){ try { return JSON.parse(s); } catch { return null; } }
  function clamp(v,a,b){ return v < a ? a : (v > b ? b : v); }

  function genRoomCode(len=4){
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "";
    for (let i=0;i<len;i++) out += chars[Math.floor(Math.random()*chars.length)];
    return out;
  }

  function sanitizeRoom(s){
    return String(s||"").trim().toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,10);
  }

  function sanitizeName(s){
    s = String(s||"Player").trim().slice(0,20);
    return s || "Player";
  }

  function pickWsUrl(){
    const fromGlobal = window.__VCS_WS_URL__;
    const fromLs = localStorage.getItem(LS_WS_KEY);
    const url = (fromGlobal || fromLs || DEFAULT_WS || "").trim();
    return url.replace(/^http/i, "ws");
  }

  // ========== HUD ==========
  const hud = document.createElement("div");
  hud.id = "vcsMpHud";
  hud.style.cssText =
    "position:fixed;left:8px;top:8px;z-index:99998;" +
    "padding:8px 10px;background:rgba(0,0,0,.55);color:#fff;" +
    "font:12px/1.35 system-ui,Segoe UI,Roboto,Arial;border-radius:10px;" +
    "max-width:min(70vw,420px);white-space:pre;pointer-events:none;user-select:none;";
  hud.textContent = "MP: initializing…";
  document.body.appendChild(hud);
  function setHud(s){ hud.textContent = s; }

  // ========== UI Overlay (Host/Join) ==========
  function buildOverlay(){
    const wrap = document.createElement("div");
    wrap.id = "vcsMpOverlay";
    wrap.style.cssText =
      "position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;" +
      "background:rgba(0,0,0,.72);padding:16px;";

    const card = document.createElement("div");
    card.style.cssText =
      "width:min(560px,92vw);border-radius:16px;background:#101113;color:#fff;" +
      "box-shadow:0 10px 40px rgba(0,0,0,.45);padding:16px 16px 12px;";

    card.innerHTML = `
      <div style="display:flex;gap:10px;align-items:center;justify-content:space-between;margin-bottom:10px;">
        <div style="font-weight:700;font-size:16px">Multiplayer (2 kişi)</div>
        <div style="opacity:.75;font-size:12px">VCS MP v2</div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
        <label style="display:block;font-size:12px;opacity:.85">
          İsim
          <input id="mpName" style="margin-top:6px;width:100%;padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:#0b0c0e;color:#fff;outline:none"/>
        </label>

        <label style="display:block;font-size:12px;opacity:.85">
          Sunucu (WS)
          <input id="mpWs" placeholder="wss://..." style="margin-top:6px;width:100%;padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:#0b0c0e;color:#fff;outline:none"/>
          <div style="margin-top:6px;font-size:11px;opacity:.7">Arkadaşın bir şey kurmaz; sadece linke girer.</div>
        </label>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
        <label style="display:block;font-size:12px;opacity:.85">
          Oda Kodu
          <input id="mpRoom" style="margin-top:6px;width:100%;padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:#0b0c0e;color:#fff;outline:none;text-transform:uppercase"/>
        </label>

        <div style="display:flex;gap:10px;align-items:flex-end;">
          <button id="mpGenRoom" style="flex:1;padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:#16181c;color:#fff;cursor:pointer">
            Oda Üret
          </button>
          <button id="mpJoin" style="flex:1;padding:10px;border-radius:10px;border:0;background:#2b6cff;color:#fff;cursor:pointer;font-weight:700">
            Katıl
          </button>
        </div>
      </div>

      <details style="margin-bottom:10px;">
        <summary style="cursor:pointer;opacity:.9">Host ayarları (sadece host için)</summary>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px;">
          <label style="display:block;font-size:12px;opacity:.85">
            Seed (opsiyonel)
            <input id="mpSeed" placeholder="boş = random" style="margin-top:6px;width:100%;padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:#0b0c0e;color:#fff;outline:none"/>
          </label>
          <label style="display:block;font-size:12px;opacity:.85">
            Mod
            <select id="mpMode" style="margin-top:6px;width:100%;padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:#0b0c0e;color:#fff;outline:none">
              <option value="survival">Survival</option>
              <option value="creative">Creative</option>
            </select>
          </label>
          <label style="display:flex;gap:10px;align-items:center;font-size:12px;opacity:.85">
            <input id="mpCheats" type="checkbox" />
            Cheats
          </label>
          <button id="mpHost" style="padding:10px;border-radius:10px;border:0;background:#21c55d;color:#0b0c0e;cursor:pointer;font-weight:800">
            Host Başlat
          </button>
        </div>
      </details>

      <div id="mpErr" style="min-height:18px;color:#ff6464;font-size:12px"></div>

      <div style="display:flex;justify-content:space-between;gap:10px;margin-top:10px;opacity:.75;font-size:11px">
        <div>İpucu: Oda kodu aynı olmalı.</div>
        <div>Ping + reconnect aktif.</div>
      </div>
    `;

    wrap.appendChild(card);
    document.body.appendChild(wrap);
    return wrap;
  }

  function buildShareOverlay(joinUrl){
    const wrap = document.createElement("div");
    wrap.style.cssText =
      "position:fixed;left:50%;top:10px;transform:translateX(-50%);" +
      "z-index:99999;background:rgba(16,17,19,.92);color:#fff;border:1px solid rgba(255,255,255,.12);" +
      "border-radius:14px;padding:10px 12px;max-width:min(92vw,720px);";
    wrap.innerHTML = `
      <div style="font-weight:800;margin-bottom:6px">Arkadaşın için link</div>
      <div style="display:flex;gap:8px;align-items:center">
        <input id="mpShareLink" readonly style="flex:1;padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:#0b0c0e;color:#fff;outline:none" />
        <button id="mpCopyLink" style="padding:10px 12px;border-radius:10px;border:0;background:#2b6cff;color:#fff;cursor:pointer;font-weight:800">Kopyala</button>
        <button id="mpCloseShare" style="padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:#16181c;color:#fff;cursor:pointer">Kapat</button>
      </div>
      <div style="margin-top:6px;font-size:11px;opacity:.75">Telefon tarayıcısında direkt açılır.</div>
    `;
    document.body.appendChild(wrap);

    const inp = wrap.querySelector("#mpShareLink");
    inp.value = joinUrl;

    const copyBtn = wrap.querySelector("#mpCopyLink");
    copyBtn.addEventListener("click", async () => {
      try{
        await navigator.clipboard.writeText(joinUrl);
        copyBtn.textContent = "Kopyalandı";
        setTimeout(()=>copyBtn.textContent="Kopyala", 1200);
      }catch{
        inp.select();
        document.execCommand("copy");
        copyBtn.textContent = "Kopyalandı";
        setTimeout(()=>copyBtn.textContent="Kopyala", 1200);
      }
    });

    wrap.querySelector("#mpCloseShare").addEventListener("click", () => wrap.remove());
    return wrap;
  }

  async function getConfig(){
    const qs = new URLSearchParams(location.search);
    let room = sanitizeRoom(qs.get("room"));
    let role = String(qs.get("role") || "").trim().toLowerCase(); // host|join
    let name = sanitizeName(qs.get("name") || "Player");
    let seed = String(qs.get("seed") || "");
    let mode = String(qs.get("mode") || "survival").trim().toLowerCase();
    let cheats = (qs.get("cheats") === "1" || qs.get("cheats") === "true");

    // allow ws url via ?ws=
    const wsFromQs = qs.get("ws");
    if (wsFromQs) localStorage.setItem(LS_WS_KEY, String(wsFromQs).trim());

    let wsUrl = pickWsUrl();

    if (room && (role === "host" || role === "join")){
      return { wsUrl, room, role, name, seed, mode, cheats };
    }

    // overlay flow
    const overlay = buildOverlay();
    const errEl = overlay.querySelector("#mpErr");
    const nameEl = overlay.querySelector("#mpName");
    const wsEl = overlay.querySelector("#mpWs");
    const roomEl = overlay.querySelector("#mpRoom");
    const genEl = overlay.querySelector("#mpGenRoom");
    const joinBtn = overlay.querySelector("#mpJoin");
    const hostBtn = overlay.querySelector("#mpHost");
    const seedEl = overlay.querySelector("#mpSeed");
    const modeEl = overlay.querySelector("#mpMode");
    const cheatsEl = overlay.querySelector("#mpCheats");

    nameEl.value = name;
    wsEl.value = wsUrl;
    roomEl.value = room || genRoomCode(4);
    seedEl.value = seed;
    modeEl.value = (mode === "creative") ? "creative" : "survival";
    cheatsEl.checked = !!cheats;

    genEl.addEventListener("click", () => {
      roomEl.value = genRoomCode(4);
    });

    function validate(){
      const r = sanitizeRoom(roomEl.value);
      const n = sanitizeName(nameEl.value);
      const w = String(wsEl.value || "").trim().replace(/^http/i,"ws");
      if (!w || !w.startsWith("ws")) return { ok:false, msg:"Sunucu (WS) adresi gerekli (wss://...)" };
      if (!r || r.length < 2) return { ok:false, msg:"Oda kodu en az 2 karakter olmalı." };
      return { ok:true, room:r, name:n, wsUrl:w };
    }

    return await new Promise((resolve) => {
      async function onAction(wantRole){
        errEl.textContent = "";
        const v = validate();
        if (!v.ok){ errEl.textContent = v.msg; return; }
        localStorage.setItem(LS_WS_KEY, v.wsUrl);

        const cfg = {
          wsUrl: v.wsUrl,
          room: v.room,
          role: wantRole,
          name: v.name,
          seed: String(seedEl.value || "").trim(),
          mode: String(modeEl.value || "survival").trim().toLowerCase(),
          cheats: !!cheatsEl.checked
        };
        overlay.remove();
        resolve(cfg);
      }

      joinBtn.addEventListener("click", () => onAction("join"));
      hostBtn.addEventListener("click", () => onAction("host"));

      // Enter to join
      overlay.addEventListener("keydown", (e) => {
        if (e.key === "Enter") onAction("join");
      });
      nameEl.focus();
      nameEl.select();
    });
  }

  // ========== Integration with existing Menu ==========
  async function waitForMenuReady(){
    for (let i=0;i<220;i++){
      if (window.__VCS_MENU_SHOW__ && document.getElementById("btnCreateConfirm")) return true;
      await sleep(50);
    }
    return false;
  }

  async function startWorldViaMenu({ worldName, worldSeed, worldMode, worldCheats }){
    const ok = await waitForMenuReady();
    if (!ok) throw new Error("Menu not ready");

    try{ window.__VCS_MENU_SHOW__("create"); }catch{}

    const nameEl = document.getElementById("nwName");
    const seedEl = document.getElementById("nwSeed");
    const modeEl = document.getElementById("nwMode");
    const cheatsEl = document.getElementById("nwCheats");
    const btn = document.getElementById("btnCreateConfirm");

    if (nameEl) nameEl.value = worldName || "MP World";
    if (seedEl) seedEl.value = String(worldSeed || "");
    if (modeEl) modeEl.value = (String(worldMode).toLowerCase() === "creative") ? "creative" : "survival";
    if (cheatsEl) cheatsEl.checked = !!worldCheats;

    btn.click();
  }

  async function waitForApp(){
    for (let i=0;i<500;i++){
      const app = window.__VCS_APP__;
      if (app && app.world && app.player && app.scene && app.camera) return app;
      await sleep(50);
    }
    return null;
  }

  // ========== Avatar Manager ==========
  class AvatarManager {
    constructor(app){
      this.app = app;
      this.scene = app.scene;
      this.camera = app.camera;
      this.avatars = new Map(); // id -> {group, body, head, tag, target:{x,y,z,yaw,pitch}, pos, yaw}
      this._running = false;
      this._raf = 0;
    }

    _makeNameSprite(name){
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const pad = 14;
      ctx.font = "700 22px system-ui,Segoe UI,Roboto,Arial";
      const w = Math.ceil(ctx.measureText(name).width) + pad*2;
      const h = 44;
      canvas.width = clamp(w, 128, 512);
      canvas.height = h;

      // redraw with final size
      const ctx2 = canvas.getContext("2d");
      ctx2.clearRect(0,0,canvas.width,canvas.height);
      ctx2.fillStyle = "rgba(0,0,0,.55)";
      ctx2.fillRect(0,0,canvas.width,canvas.height);
      ctx2.strokeStyle = "rgba(255,255,255,.18)";
      ctx2.strokeRect(0.5,0.5,canvas.width-1,canvas.height-1);
      ctx2.fillStyle = "#fff";
      ctx2.font = "700 22px system-ui,Segoe UI,Roboto,Arial";
      ctx2.textAlign = "center";
      ctx2.textBaseline = "middle";
      ctx2.fillText(name, canvas.width/2, canvas.height/2);

      const tex = new THREE.CanvasTexture(canvas);
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;

      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
      const spr = new THREE.Sprite(mat);
      // scale: keep readable
      spr.scale.set(canvas.width/160, canvas.height/160, 1);
      return spr;
    }

    _colorFromId(id){
      // deterministic hue
      let h = 0;
      for (let i=0;i<id.length;i++) h = (h*31 + id.charCodeAt(i)) >>> 0;
      const hue = h % 360;
      const col = new THREE.Color(`hsl(${hue} 75% 55%)`);
      return col;
    }

    ensure(id, name){
      if (this.avatars.has(id)) return this.avatars.get(id);

      const group = new THREE.Group();
      group.name = `mp_avatar_${id}`;

      const col = this._colorFromId(id);

      const bodyGeo = new THREE.BoxGeometry(0.55, 1.05, 0.28);
      const headGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
      const mat = new THREE.MeshLambertMaterial({ color: col });

      const body = new THREE.Mesh(bodyGeo, mat);
      const head = new THREE.Mesh(headGeo, mat);

      // Prevent interaction raycasts from ever hitting remote avatars (no mechanic interference).
      body.raycast = () => {};
      head.raycast = () => {};

      // feet is y=0; body center at 0.62; head center at 1.33
      body.position.set(0, 0.62, 0);
      head.position.set(0, 1.33, 0);

      const tag = this._makeNameSprite(name || "?");
      tag.raycast = () => {};
      tag.position.set(0, 1.95, 0);

      group.add(body);
      group.add(head);
      group.add(tag);

      this.scene.add(group);

      const av = {
        group, body, head, tag,
        target: { x:0,y:0,z:0, yaw:0, pitch:0 },
        pos: { x:0,y:0,z:0 },
        yaw: 0,
        lastSeenAt: now()
      };
      this.avatars.set(id, av);
      return av;
    }

    remove(id){
      const av = this.avatars.get(id);
      if (!av) return;
      try{
        av.group.parent && av.group.parent.remove(av.group);
      }catch{}
      try{
        av.body.geometry && av.body.geometry.dispose();
        av.head.geometry && av.head.geometry.dispose();
        av.body.material && av.body.material.dispose();
        av.tag.material && av.tag.material.dispose();
        av.tag.material && av.tag.material.map && av.tag.material.map.dispose();
      }catch{}
      this.avatars.delete(id);
    }

    setTarget(id, name, state){
      if (!state || !state.p) return;
      const av = this.ensure(id, name);

      const EYE = 1.62;
      const px = state.p[0] || 0;
      const py = state.p[1] || 0;
      const pz = state.p[2] || 0;
      av.target.x = px;
      av.target.y = py - EYE;
      av.target.z = pz;
      av.target.yaw = Number(state.y || 0);
      av.target.pitch = Number(state.pi || 0);
      av.lastSeenAt = now();
    }

    start(){
      if (this._running) return;
      this._running = true;
      const tick = () => {
        if (!this._running) return;
        this._raf = requestAnimationFrame(tick);

        const camQ = this.camera?.quaternion;
        const t = now();

        for (const [id, av] of this.avatars){
          // fade out / remove if stale
          if (t - av.lastSeenAt > 15000){
            // keep for a bit then remove
            if (t - av.lastSeenAt > 25000){
              this.remove(id);
              continue;
            }
          }

          const lerp = 0.18;
          av.pos.x += (av.target.x - av.pos.x) * lerp;
          av.pos.y += (av.target.y - av.pos.y) * lerp;
          av.pos.z += (av.target.z - av.pos.z) * lerp;
          av.yaw += (av.target.yaw - av.yaw) * 0.25;

          av.group.position.set(av.pos.x, av.pos.y, av.pos.z);
          av.group.rotation.set(0, av.yaw, 0);

          if (camQ && av.tag){
            av.tag.quaternion.copy(camQ);
          }
        }
      };
      tick();
    }

    stop(){
      this._running = false;
      cancelAnimationFrame(this._raf);
    }
  }

  // ========== NetClient ==========
  class NetClient {
    constructor({ wsUrl, room, role, name }){
      this.wsUrl = wsUrl;
      this.room = room;
      this.role = role;
      this.name = name;

      this.ws = null;
      this.id = null;
      this.connected = false;

      this.roomInfo = null; // {seed, mode, cheats}
      this.remote = new Map(); // id -> {name, state}
      this.suppress = false;

      this.lastBlockSeq = 0;
      this._pendingBlocks = []; // while disconnected

      this._stateTimer = null;
      this._hudTimer = null;
      this._pingTimer = null;
      this._rtt = null;
      this._pingNonce = 0;
      this._pingSentAt = 0;

      this._connectPromise = null;
      this._connectResolve = null;
      this._connectReject = null;

      this._reconnectTimer = null;
      this._reconnectBackoff = 800;
      this._wantReconnect = true;

      this.app = null;
      this.avatarMgr = null;
    }

    send(obj){
      if (!this.ws || this.ws.readyState !== 1) return false;
      try{
        this.ws.send(JSON.stringify(obj));
        return true;
      }catch{
        return false;
      }
    }

    _setConnected(v){
      this.connected = v;
      if (!v) return;
      this._reconnectBackoff = 800;
    }

    _scheduleReconnect(){
      if (!this._wantReconnect) return;
      if (this._reconnectTimer) return;

      const delay = clamp(this._reconnectBackoff, 800, 12000);
      this._reconnectBackoff = Math.min(12000, Math.floor(this._reconnectBackoff * 1.6));

      this._reconnectTimer = setTimeout(() => {
        this._reconnectTimer = null;
        this._reconnect().catch(() => {});
      }, delay);
    }

    async _reconnect(){
      if (this.connected) return;
      setHud(`MP: bağlantı koptu\nreconnect deniyor…`);
      try{
        await this.connect({ resume:true });
        setHud(`MP: yeniden bağlandı\nroom=${this.room}\nping=${this._rtt ?? "?"}ms`);
      }catch(e){
        setHud(`MP: reconnect başarısız\n${String(e.message||e)}`);
        this._scheduleReconnect();
      }
    }

    connect(extra){
      // Single-flight
      if (this._connectPromise) return this._connectPromise;

      this._connectPromise = new Promise((resolve, reject) => {
        this._connectResolve = resolve;
        this._connectReject = reject;

        const ws = new WebSocket(this.wsUrl);
        this.ws = ws;

        let helloSent = false;

        const done = (ok, payload) => {
          this._connectPromise = null;
          const r = this._connectResolve;
          const j = this._connectReject;
          this._connectResolve = null;
          this._connectReject = null;
          if (ok) r && r(payload);
          else j && j(payload);
        };

        ws.addEventListener("open", () => {
          helloSent = true;
          const seed = extra?.seed;
          const mode = extra?.mode;
          const cheats = extra?.cheats;

          this.send({
            t: "hello",
            room: this.room,
            role: this.role,
            name: this.name,
            seed,
            mode,
            cheats,
            lastSeq: this.lastBlockSeq || 0
          });
        });

        ws.addEventListener("message", (ev) => {
          const msg = safeJsonParse(ev.data);
          if (!msg || !msg.t) return;

          if (msg.t === "err"){
            const code = msg.code || "ERR";
            // permanent errors should not auto-reconnect
            if (["ROOM_FULL","NO_SUCH_ROOM","ROOM_HAS_HOST","ROOM_MISSING","ROOM_EXISTS"].includes(code)){
              this._wantReconnect = false;
            }

            if (this._connectReject){
              done(false, new Error(`Server error: ${code}`));
              try{ ws.close(); }catch{}
            }
            return;
          }

          if (msg.t === "hello_ok"){
            this.id = msg.id;
            this._setConnected(true);
          }

          if (msg.t === "room_info"){
            this.roomInfo = { seed: msg.seed, mode: msg.mode, cheats: msg.cheats };
            // handshake complete
            if (this._connectResolve) done(true, this.roomInfo);
            return;
          }

          // after handshake
          this._handleMessage(msg);
        });

        ws.addEventListener("close", () => {
          const wasConnecting = !!this._connectReject;
          this._setConnected(false);

          if (wasConnecting && helloSent){
            done(false, new Error("Connection closed during handshake"));
            return;
          }

          // keep loops; try reconnect
          this._scheduleReconnect();
        });

        ws.addEventListener("error", () => {
          // let close handle
        });
      });

      return this._connectPromise;
    }

    _handleMessage(msg){
      switch (msg.t){
        case "players": {
          const list = Array.isArray(msg.list) ? msg.list : [];
          for (const p of list){
            if (!p || !p.id || p.id === this.id) continue;
            const cur = this.remote.get(p.id) || { name: p.name || "?", state: null };
            cur.name = p.name || cur.name;
            cur.state = p.state || cur.state;
            this.remote.set(p.id, cur);

            if (this.avatarMgr && cur.state){
              this.avatarMgr.setTarget(p.id, cur.name, cur.state);
            }
          }
          break;
        }

        case "player_left": {
          const id = msg.id;
          if (!id) break;
          this.remote.delete(id);
          if (this.avatarMgr) this.avatarMgr.remove(id);
          break;
        }

        case "state": {
          if (!msg.id) break;
          const id = msg.id;
          const name = msg.name || "?";
          const st = msg.state || null;

          if (id === this.id) break;

          const cur = this.remote.get(id) || { name, state: null };
          cur.name = name || cur.name;
          cur.state = st || cur.state;
          this.remote.set(id, cur);

          if (this.avatarMgr && st){
            this.avatarMgr.setTarget(id, cur.name, st);
          }
          break;
        }

        case "events": {
          const list = Array.isArray(msg.list) ? msg.list : [];
          // apply in order
          list.sort((a,b) => (a.seq|0) - (b.seq|0));
          for (const ev of list){
            const seq = ev.seq|0;
            if (seq <= this.lastBlockSeq) continue;
            this.lastBlockSeq = seq;
            this.applyRemoteBlock(ev.x|0, ev.y|0, ev.z|0, ev.id);
          }
          break;
        }

        case "block": {
          const seq = msg.seq|0;
          if (seq && seq <= this.lastBlockSeq) break;
          if (seq) this.lastBlockSeq = seq;

          const b = msg.block || null;
          if (!b) break;
          this.applyRemoteBlock(b.x|0, b.y|0, b.z|0, b.id);
          break;
        }

        case "pong": {
          const n = msg.n|0;
          if (n !== this._pingNonce) break;
          const rtt = now() - this._pingSentAt;
          this._rtt = rtt|0;
          break;
        }
      }
    }

    attachWorldHooks(app){
      const world = app.world;
      if (!world || world.__vcsMpWrapped) return;
      world.__vcsMpWrapped = true;

      const origSetBlock = world.setBlock.bind(world);

      world.setBlock = (x,y,z,id) => {
        // Always apply locally
        origSetBlock(x,y,z,id);

        // Broadcast or queue
        if (this.suppress) return;

        const payload = { t:"block", block:{ x:x|0, y:y|0, z:z|0, id:(id===undefined?null:id) } };

        if (this.connected){
          this.send(payload);
        } else {
          // queue while offline (cap)
          this._pendingBlocks.push(payload);
          if (this._pendingBlocks.length > 500) this._pendingBlocks.splice(0, this._pendingBlocks.length - 500);
        }
      };
    }

    applyRemoteBlock(x,y,z,id){
      const app = this.app || window.__VCS_APP__;
      const world = app?.world;
      if (!world) return;

      // Prevent re-broadcast
      this.suppress = true;
      try{
        world.setBlock(x,y,z,id);
      }finally{
        this.suppress = false;
      }
    }

    bindApp(app){
      this.app = app;
      if (!this.avatarMgr){
        this.avatarMgr = new AvatarManager(app);
        this.avatarMgr.start();
      }
    }

    startLoops(app){
      this.bindApp(app);

      // State loop (15 Hz-ish)
      if (this._stateTimer) clearInterval(this._stateTimer);
      this._stateTimer = setInterval(() => {
        if (!this.connected) return;
        const p = app.player;
        if (!p || !p.pos) return;

        const t = now();
        this.send({
          t: "state",
          state: {
            p: [p.pos.x, p.pos.y, p.pos.z],
            y: p.yaw,
            pi: p.pitch,
            ts: t
          }
        });
      }, 66);

      // Ping loop
      if (this._pingTimer) clearInterval(this._pingTimer);
      this._pingTimer = setInterval(() => {
        if (!this.connected) return;
        this._pingNonce = (this._pingNonce + 1) | 0;
        this._pingSentAt = now();
        this.send({ t:"ping", n: this._pingNonce });
      }, 2000);

      // HUD loop
      if (this._hudTimer) clearInterval(this._hudTimer);
      this._hudTimer = setInterval(() => {
        const others = [];
        for (const [id, r] of this.remote){
          if (!r) continue;
          others.push(r.name || "?");
        }
        const ping = (this._rtt == null) ? "?" : String(this._rtt);
        const st = this.connected ? "online" : "offline";
        const room = this.room;
        const cnt = others.length;

        setHud(
          `MP: ${st}\nroom=${room}  players=${1+cnt}/2\nping=${ping}ms` +
          (others.length ? `\nother=${others.join(", ")}` : "")
        );
      }, 350);

      // Flush queued blocks after connect
      // (best-effort; the server will order them)
      const flush = () => {
        if (!this.connected) return;
        if (!this._pendingBlocks.length) return;
        const q = this._pendingBlocks.splice(0, this._pendingBlocks.length);
        for (const msg of q) this.send(msg);
      };
      setInterval(flush, 600).unref?.();
    }

    close(){
      this._wantReconnect = false;
      try{ this.ws?.close(); }catch{}
      this.connected = false;
      if (this._stateTimer) clearInterval(this._stateTimer);
      if (this._hudTimer) clearInterval(this._hudTimer);
      if (this._pingTimer) clearInterval(this._pingTimer);
      if (this.avatarMgr) this.avatarMgr.stop();
      if (this._reconnectTimer) clearTimeout(this._reconnectTimer);
    }
  }

  // ========== Main ==========
  async function run(){
    const cfg = await getConfig();

    const wsUrl = cfg.wsUrl;
    const room = sanitizeRoom(cfg.room);
    const role = (cfg.role === "host") ? "host" : "join";
    const name = sanitizeName(cfg.name);
    const seed = String(cfg.seed || "").trim();
    const mode = (String(cfg.mode || "survival").toLowerCase() === "creative") ? "creative" : "survival";
    const cheats = !!cfg.cheats;

    setHud(`MP: bağlanıyor…\nroom=${room}\nrole=${role}`);

    const net = new NetClient({ wsUrl, room, role, name });

    // Connect to learn seed/mode/cheats (for join) or register room (for host)
    let info = null;
    try{
      info = await net.connect({
        seed: (role === "host" ? (seed || String(Math.floor(Math.random()*1e9))) : null),
        mode: (role === "host" ? mode : null),
        cheats: (role === "host" ? cheats : false)
      });
    }catch(e){
      setHud(`MP: connect failed\n${String(e.message||e)}`);
      return;
    }

    const worldName = `MP ${room}`;
    const worldSeed = info.seed;
    const worldMode = info.mode || "survival";
    const worldCheats = !!info.cheats;

    setHud(`MP: world başlıyor…\nseed=${worldSeed}`);

    await startWorldViaMenu({ worldName, worldSeed, worldMode, worldCheats });

    const app = await waitForApp();
    if (!app){
      setHud("MP: app not found (bundle patch missing?)");
      return;
    }

    net.attachWorldHooks(app);
    net.startLoops(app);

    window.__VCS_NET__ = net;

    setHud(`MP: online\nroom=${room}\nping=?ms`);

    if (role === "host"){
      const base = location.href.split("?")[0].replace(/\/mp\.html$/,"/mp.html");
      const joinUrl = `${base}?room=${encodeURIComponent(room)}&role=join`;
      buildShareOverlay(joinUrl);
    }
  }

  run().catch(err => setHud("MP: fatal\n" + (err?.stack || err)));

})();
