/**
 * VoxelCraftSimulator MP Server (Two-Player Refined) - protocol v2
 *
 * Goals:
 * - Max 2 players per room (host + join)
 * - Deterministic block ordering via per-room monotonic seq
 * - Join catch-up via lastSeq (send only missing events)
 * - Ping/pong for RTT measurement
 * - Host reconnect / host re-claim supported
 *
 * Note: In-memory state only. Server restarts reset rooms.
 */
const http = require("http");
const { WebSocketServer } = require("ws");

const PORT = Number(process.env.PORT || 8080);

const ROOM_TTL_EMPTY_MS = 10 * 60 * 1000; // keep empty rooms for 10 minutes to allow reconnect

// room -> {
//   seed, mode, cheats,
//   createdAt, lastActiveAt,
//   seq, events: [{seq,x,y,z,id,ts,from}],
//   clients: Map(clientId -> {ws,name,isHost,lastState,lastSeenAt}),
//   hostId: clientId|null,
// }
const rooms = new Map();

function jsonSend(ws, obj){
  if (!ws || ws.readyState !== 1) return;
  ws.send(JSON.stringify(obj));
}

function now(){ return Date.now(); }

function genId(){
  return Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2);
}

function sanitizeRoom(s){
  return String(s || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
}

function roomPlayersSnapshot(roomObj){
  const list = [];
  for (const [id, c] of roomObj.clients){
    list.push({ id, name: c.name || "?", isHost: !!c.isHost, state: c.lastState || null });
  }
  return list;
}

function broadcast(roomObj, obj){
  for (const [, c] of roomObj.clients){
    jsonSend(c.ws, obj);
  }
}

function cleanupRooms(){
  const t = now();
  for (const [room, r] of rooms){
    if (r.clients.size > 0) continue;
    if (t - (r.lastActiveAt || r.createdAt) > ROOM_TTL_EMPTY_MS){
      rooms.delete(room);
    }
  }
}
setInterval(cleanupRooms, 30 * 1000).unref();

const server = http.createServer((req, res) => {
  if (req.url === "/healthz"){
    res.writeHead(200, {"content-type":"text/plain"});
    res.end("ok");
    return;
  }
  res.writeHead(200, {"content-type":"text/plain"});
  res.end("vcs-mp-server v2 ok");
});

const wss = new WebSocketServer({ server });

wss.on("connection", (ws) => {
  const clientId = genId();
  let joinedRoom = null;
  let role = "join"; // 'host'|'join'

  function leaveRoom(){
    if (!joinedRoom) return;
    const roomObj = rooms.get(joinedRoom);
    if (!roomObj) return;

    const c = roomObj.clients.get(clientId);
    roomObj.clients.delete(clientId);

    // if host left, clear hostId
    if (c && c.isHost && roomObj.hostId === clientId){
      roomObj.hostId = null;
    }

    roomObj.lastActiveAt = now();

    // notify remaining
    if (roomObj.clients.size > 0){
      broadcast(roomObj, { t:"player_left", id: clientId });
      broadcast(roomObj, { t:"players", list: roomPlayersSnapshot(roomObj) });
    }

    // keep room for TTL (may be re-claimed)
    joinedRoom = null;
  }

  ws.on("message", (buf) => {
    const raw = String(buf || "");
    let msg = null;
    try { msg = JSON.parse(raw); } catch { return; }
    if (!msg || typeof msg !== "object") return;

    if (msg.t === "ping"){
      // echo for RTT
      jsonSend(ws, { t:"pong", n: msg.n, ts: now() });
      return;
    }

    if (msg.t === "hello"){
      const room = sanitizeRoom(msg.room);
      const wantRole = String(msg.role || "join").toLowerCase();
      const name = String(msg.name || "Player").slice(0, 20);
      const lastSeq = Number.isFinite(msg.lastSeq) ? Number(msg.lastSeq) : (msg.lastSeq|0);

      if (!room){
        jsonSend(ws, { t:"err", code:"ROOM_MISSING" });
        ws.close(); return;
      }

      role = (wantRole === "host") ? "host" : "join";

      // host create or reclaim
      if (role === "host"){
        if (!rooms.has(room)){
          const seed = String(msg.seed || Math.floor(Math.random()*1e9));
          const mode = (String(msg.mode || "survival").toLowerCase() === "creative") ? "creative" : "survival";
          const cheats = !!msg.cheats;

          const roomObj = {
            seed, mode, cheats,
            createdAt: now(),
            lastActiveAt: now(),
            seq: 0,
            events: [],
            clients: new Map(),
            hostId: null
          };
          rooms.set(room, roomObj);
        }

        const roomObj = rooms.get(room);

        // enforce max 2 clients
        if (roomObj.clients.size >= 2){
          jsonSend(ws, { t:"err", code:"ROOM_FULL" });
          ws.close(); return;
        }

        // reclaim host only if no active host
        if (roomObj.hostId && roomObj.clients.has(roomObj.hostId)){
          jsonSend(ws, { t:"err", code:"ROOM_HAS_HOST" });
          ws.close(); return;
        }

        joinedRoom = room;
        roomObj.clients.set(clientId, { ws, name, isHost:true, lastState:null, lastSeenAt: now() });
        roomObj.hostId = clientId;
        roomObj.lastActiveAt = now();

        jsonSend(ws, { t:"hello_ok", proto:2, id: clientId, room, role:"host" });
        jsonSend(ws, { t:"room_info", room, seed: roomObj.seed, mode: roomObj.mode, cheats: roomObj.cheats });

        jsonSend(ws, { t:"players", list: roomPlayersSnapshot(roomObj) });

        // optional catch-up if reconnecting late
        if (roomObj.events.length){
          const missing = roomObj.events.filter(e => e.seq > (lastSeq||0));
          if (missing.length) jsonSend(ws, { t:"events", list: missing.slice(-50000) });
        }

        // notify others
        broadcast(roomObj, { t:"players", list: roomPlayersSnapshot(roomObj) });

        return;
      }

      // join
      const roomObj = rooms.get(room);
      if (!roomObj){
        jsonSend(ws, { t:"err", code:"NO_SUCH_ROOM" });
        ws.close(); return;
      }

      if (roomObj.clients.size >= 2){
        jsonSend(ws, { t:"err", code:"ROOM_FULL" });
        ws.close(); return;
      }

      joinedRoom = room;
      roomObj.clients.set(clientId, { ws, name, isHost:false, lastState:null, lastSeenAt: now() });
      roomObj.lastActiveAt = now();

      jsonSend(ws, { t:"hello_ok", proto:2, id: clientId, room, role:"join" });
      jsonSend(ws, { t:"room_info", room, seed: roomObj.seed, mode: roomObj.mode, cheats: roomObj.cheats });

      jsonSend(ws, { t:"players", list: roomPlayersSnapshot(roomObj) });

      if (roomObj.events.length){
        const missing = roomObj.events.filter(e => e.seq > (lastSeq||0));
        if (missing.length) jsonSend(ws, { t:"events", list: missing.slice(-50000) });
      }

      broadcast(roomObj, { t:"players", list: roomPlayersSnapshot(roomObj) });
      return;
    }

    // must be in room after this point
    if (!joinedRoom) return;
    const roomObj = rooms.get(joinedRoom);
    if (!roomObj) return;

    // state broadcast (non-authoritative)
    if (msg.t === "state"){
      const c = roomObj.clients.get(clientId);
      if (!c) return;
      c.lastSeenAt = now();
      const st = msg.state || null;
      if (!st) return;

      // keep latest (for new join snapshot)
      c.lastState = st;

      // broadcast to everyone (including sender ok)
      broadcast(roomObj, { t:"state", id: clientId, name: c.name, state: st });
      return;
    }

    if (msg.t === "block"){
      const c = roomObj.clients.get(clientId);
      if (!c) return;
      c.lastSeenAt = now();

      const b = msg.block || null;
      if (!b) return;
      const x = b.x|0, y = b.y|0, z = b.z|0;
      const id = (b.id === null || b.id === undefined) ? null : String(b.id);

      const seq = ++roomObj.seq;
      const ev = { seq, x, y, z, id, ts: now(), from: clientId };
      roomObj.events.push(ev);
      if (roomObj.events.length > 60000) roomObj.events.splice(0, roomObj.events.length - 60000);

      // broadcast to ALL (including sender) so ordering is consistent
      broadcast(roomObj, { t:"block", seq, id: clientId, block: { x,y,z,id } });
      return;
    }
  });

  ws.on("close", () => {
    leaveRoom();
  });

  ws.on("error", () => {
    // ignore; close will handle cleanup
  });
});

server.listen(PORT, () => {
  console.log("vcs-mp-server v2 listening on", PORT);
});
