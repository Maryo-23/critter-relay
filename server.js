const WebSocket = require('ws');
const http = require('http');
const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify({ status: 'Critter Combat TCG Relay', rooms: Object.keys(rooms).length }));
});

const wss = new WebSocket.Server({ server });
const rooms = {};
const roomState = {};

wss.on('connection', (ws) => {
  ws._room = null;

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw);
      if (msg.roomId) {
        if (ws._room && rooms[ws._room]) {
          rooms[ws._room] = rooms[ws._room].filter(c => c !== ws);
        }
        ws._room = msg.roomId;
        if (!rooms[msg.roomId]) rooms[msg.roomId] = [];
        if (!roomState[msg.roomId]) roomState[msg.roomId] = { offer: null, answer: null };
        rooms[msg.roomId].push(ws);
        const peerCount = rooms[msg.roomId].length;
        ws.send(JSON.stringify({ type: 'joined', roomId: msg.roomId, peers: peerCount }));
        broadcast(ws._room, { type: 'peerJoined', peers: peerCount }, ws);
        if (roomState[msg.roomId].offer) ws.send(JSON.stringify(roomState[msg.roomId].offer));
        if (roomState[msg.roomId].answer) ws.send(JSON.stringify(roomState[msg.roomId].answer));
        return;
      }
      if (ws._room) {
        if (msg.type === 'offer') roomState[ws._room].offer = msg;
        if (msg.type === 'answer') roomState[ws._room].answer = msg;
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
      if (rooms[ws._room].length === 0) {
        delete rooms[ws._room];
        delete roomState[ws._room];
      }
    }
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
  console.log(`Relay running on port ${PORT}`);
});
