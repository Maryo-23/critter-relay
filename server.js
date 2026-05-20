// Minimal WebSocket Relay Server for Critter Combat TCG P2P Signaling
// Run with: node server.js
// Or deploy to any Node.js hosting (Railway, Render, Fly.io, etc.)

const WebSocket = require('ws');
const http = require('http');

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify({ status: 'Critter Combat TCG Relay', rooms: Object.keys(rooms).length }));
});

const wss = new WebSocket.Server({ server });

const rooms = {}; // { roomId: [ws1, ws2, ...] }

wss.on('connection', (ws) => {
  ws._room = null;

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw);

      // Join room
      if (msg.roomId) {
        // Leave previous room
        if (ws._room && rooms[ws._room]) {
          rooms[ws._room] = rooms[ws._room].filter(c => c !== ws);
        }
        ws._room = msg.roomId;
        if (!rooms[msg.roomId]) rooms[msg.roomId] = [];
        rooms[msg.roomId].push(ws);
        ws.send(JSON.stringify({ type: 'joined', roomId: msg.roomId, peers: rooms[msg.roomId].length }));
        // Notify others in room
        broadcast(ws._room, { type: 'peerJoined', peers: rooms[msg.roomId].length }, ws);
        return;
      }

      // Broadcast any other message to room peers
      if (ws._room) {
        broadcast(ws._room, msg, ws);
      }
    } catch (e) {
      console.warn('Invalid message:', raw.toString().slice(0, 200));
    }
  });

  ws.on('close', () => {
    if (ws._room && rooms[ws._room]) {
      rooms[ws._room] = rooms[ws._room].filter(c => c !== ws);
      broadcast(ws._room, { type: 'peerLeft', peers: rooms[ws._room].length });
      if (rooms[ws._room].length === 0) delete rooms[ws._room];
    }
  });

  ws.on('error', (e) => {
    console.warn('WS error:', e.message);
  });
});

function broadcast(roomId, msg, excludeWs) {
  if (!rooms[roomId]) return;
  const data = JSON.stringify(msg);
  rooms[roomId].forEach(client => {
    if (client !== excludeWs && client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

server.listen(PORT, () => {
  console.log(`Relay server running on port ${PORT}`);
  console.log(`WebSocket: ws://localhost:${PORT}`);
});
