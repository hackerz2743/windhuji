import http from 'http';
import { WebSocketServer } from 'ws';

const PORT = process.env.PORT || 3001;

const server = http.createServer((req, res) => {
  if (req.url === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, peers: peers.size }));
    return;
  }
  res.writeHead(404);
  res.end('ChaosPrep Live Peers Server');
});

const wss = new WebSocketServer({ server, path: '/ws' });

/** @type {Map<import('ws').WebSocket, { profile: any }>} */
const peers = new Map();
/** @type {any[]} */
const customGroups = [];

function broadcastPeers() {
  const list = [];
  for (const [, entry] of peers) {
    if (entry.profile) list.push(entry.profile);
  }
  const payload = JSON.stringify({ type: 'peers_state', peers: list });
  for (const [client] of peers) {
    if (client.readyState === 1) {
      client.send(payload);
    }
  }
}

wss.on('connection', (ws) => {
  peers.set(ws, { profile: null });

  if (customGroups.length > 0) {
    ws.send(JSON.stringify({ type: 'groups_state', groups: customGroups }));
  }

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.type === 'presence' && msg.profile) {
        peers.set(ws, { profile: msg.profile });
        broadcastPeers();
      } else if (msg.type === 'nudge' && msg.targetId) {
        const nudgePayload = JSON.stringify({
          type: 'nudge',
          fromName: msg.fromName,
          fromCode: msg.fromCode,
          message: msg.message,
        });
        for (const [client, entry] of peers) {
          if (
            client.readyState === 1 &&
            entry.profile &&
            (entry.profile.id === msg.targetId || entry.profile.friendCode === msg.targetId)
          ) {
            client.send(nudgePayload);
          }
        }
      } else if (msg.type === 'voice_signal' && msg.targetId) {
        const payload = JSON.stringify({
          type: 'voice_signal',
          fromId: msg.fromId,
          signal: msg.signal,
        });
        for (const [client, entry] of peers) {
          if (
            client.readyState === 1 &&
            entry.profile &&
            (entry.profile.id === msg.targetId || entry.profile.friendCode === msg.targetId)
          ) {
            client.send(payload);
          }
        }
      } else if (msg.type === 'create_group' && msg.group) {
        customGroups.push(msg.group);
        const payload = JSON.stringify({ type: 'groups_state', groups: customGroups });
        for (const [client] of peers) {
          if (client.readyState === 1) client.send(payload);
        }
      }
    } catch {
      // ignore invalid messages
    }
  });

  ws.on('close', () => {
    peers.delete(ws);
    broadcastPeers();
  });
});

server.listen(PORT, () => {
  console.log(`ChaosPrep Live WebSocket server listening on http://localhost:${PORT}`);
});
