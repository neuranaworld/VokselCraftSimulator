# VCS Multiplayer Server (Two-Player Refined)

This is a tiny WebSocket server for VoxelCraftSimulator multiplayer.

## Run locally
- `npm install`
- `npm start` (listens on `PORT=8080` by default)

## Deploy
Any Node host that exposes `process.env.PORT` (Render/Fly/Railway/etc).

Client expects a WebSocket URL like:
- `wss://<your-service>.onrender.com`

## Protocol v2 highlights
- **Max 2 players per room** (host + join)
- **Monotonic block `seq`** for consistent ordering
- **Catch-up**: clients can send `lastSeq` in `hello`, server returns only missing `events`
- **ping/pong** for RTT display
- **Host reclaim**: if the host disconnects, a reconnecting host can re-claim the room (if no active host is present)

Room state is **in-memory** (server restart clears rooms).
