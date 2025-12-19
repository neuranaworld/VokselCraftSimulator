# Multiplayer (Two-Player Refined, v33)

Singleplayer stays **unchanged** (`index.html`). Multiplayer runs on `mp.html`.

## 1) Deploy server
Deploy `/server` as a Node Web Service (Render/Fly/Railway etc). After deploy you will have:
- HTTPS: `https://YOUR-SERVICE.onrender.com`
- WSS:  `wss://YOUR-SERVICE.onrender.com`

The server enforces **max 2 players per room**.

## 2) Configure client (one-time)
Open `net/mp.js` and set:
- `DEFAULT_WS = "wss://YOUR-SERVICE.onrender.com"`

(Alternative: set `window.__VCS_WS_URL__` before loading `net/mp.js`.)

## 3) Host / Join

### Easiest (no query params)
Open:
- `mp.html`
A small overlay will ask:
- name
- WS url
- room code
Then you can click **Host Başlat** or **Katıl**.

When you host, it shows a **share link** you can send to your friend.

### Optional (query params)
Host:
- `mp.html?room=ABCD&role=host&name=Baran&seed=12345&mode=survival`

Join:
- `mp.html?room=ABCD&role=join&name=Rust`

## Notes
- Block placement/break events are ordered with `seq` on the server so both clients stay consistent.
- Ping is shown on HUD; reconnect attempts automatically.
- Room state is in-memory (server restart clears rooms).
