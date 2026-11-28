const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(__dirname));

const roomOf = new Map(), socks = new Map();
const rooms = new Map();
let seq = 1;

const lobby = () => [...rooms.values()].filter(r => !r.guest)
  .map(r => ({ id: r.id, host: r.hostName, N: r.N, time: r.time, hostId: r.host }));
const pushLobby = () => io.emit('lobby', lobby());
const sock = id => socks.get(id);

// игрок выходит из своей комнаты (ожидающей или идущей игры)
function leave(socket) {
  const id = roomOf.get(socket.id); if (!id) return;
  roomOf.delete(socket.id); socket.leave(id);
  const r = rooms.get(id); if (!r) return;
  rooms.delete(id);
  const other = sock(r.host === socket.id ? r.guest : r.host);
  if (other) { roomOf.delete(other.id); other.leave(id); other.emit('opponentLeft'); }
  pushLobby();
}

io.on('connection', socket => {
  console.log('Игрок подключился:', socket.id);
  socks.set(socket.id, socket);
  socket.emit('lobby', lobby());

  socket.on('createGame', ({ name, N, time }) => {
    console.log('createGame от', socket.id);
    leave(socket);
    N = Math.min(20, Math.max(4, parseInt(N) || 10));
    const r = { id: String(seq++), host: socket.id, hostName: String(name || 'Игрок').slice(0, 20), N, time: Math.min(300, Math.max(0, parseInt(time) || 0)), guest: null };
    rooms.set(r.id, r); roomOf.set(socket.id, r.id); socket.join(r.id);
    socket.emit('waiting'); pushLobby();
  });

  socket.on('joinGame', ({ id, name }) => {
    const r = rooms.get(id);
    if (!r || r.guest || r.host === socket.id) return socket.emit('errorMsg', 'Эта игра уже недоступна');
    leave(socket);
    r.guest = socket.id; r.guestName = String(name || 'Игрок').slice(0, 20);
    roomOf.set(socket.id, r.id); socket.join(r.id);
    const hostBlack = Math.random() < 0.5; // кто ходит первым — случайно
    sock(r.host).emit('start', { room: r.id, N: r.N, time: r.time, side: hostBlack ? 'B' : 'R', opponent: r.guestName });
    socket.emit('start', { room: r.id, N: r.N, time: r.time, side: hostBlack ? 'R' : 'B', opponent: r.hostName });
    pushLobby();
  });

  // пересылаем действия обоим игрокам комнаты
  socket.on('action', a => {
    const r = rooms.get(roomOf.get(socket.id)); if (!r || !r.guest || !a) return;
    if (a.t === 'click' && Number.isInteger(a.x) && Number.isInteger(a.y)) io.to(r.id).emit('action', { t: 'click', x: a.x, y: a.y });
    else if (a.t === 'cancel') io.to(r.id).emit('action', { t: 'cancel' });
    else if (a.t === 'timeout' && Number.isInteger(a.n)) io.to(r.id).emit('action', { t: 'timeout', n: a.n });
  });

  socket.on('offerEnd', () => socket.to(roomOf.get(socket.id)).emit('offerEnd'));
  socket.on('endAnswer', ok => {
    const room = roomOf.get(socket.id); if (!room) return;
    if (ok) io.to(room).emit('action', { t: 'finish' }); else socket.to(room).emit('endDeclined');
  });

  socket.on('leaveGame', () => leave(socket));
  socket.on('disconnect', () => { console.log('Игрок отключился:', socket.id); leave(socket); socks.delete(socket.id); });
});

server.listen(3001, '0.0.0.0', () => console.log('Сервер запущен: http://localhost:3001'));
