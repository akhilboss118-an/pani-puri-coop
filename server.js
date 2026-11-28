/* Pani Puri Simulator - local server: static files + co-op WebSocket rooms. No dependencies (Node 14+). */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');
const PORT = +process.env.PORT || 3000, ROOT = __dirname;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.ttf': 'font/ttf', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.md': 'text/plain' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/api/coop/health') { res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); return res.end('{"ok":true}'); }
  if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(f).pipe(res);
});

/* ---- minimal WebSocket (RFC 6455) ---- */
function frame(str) {
  const b = Buffer.from(str), n = b.length;
  const h = n < 126 ? Buffer.from([0x81, n]) : n < 65536 ? Buffer.from([0x81, 126, n >> 8, n & 255]) : (() => { const x = Buffer.alloc(10); x[0] = 0x81; x[1] = 127; x.writeBigUInt64BE(BigInt(n), 2); return x; })();
  return Buffer.concat([h, b]);
}
function attach(sock, onMsg, onClose) {
  let buf = Buffer.alloc(0), frags = [];
  sock.on('data', (d) => {
    buf = Buffer.concat([buf, d]);
    for (;;) {
      if (buf.length < 2) return;
      const op = buf[0] & 15, fin = buf[0] & 128, masked = buf[1] & 128; let len = buf[1] & 127, off = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      if (len > 1 << 20) return sock.destroy();
      if (buf.length < off + (masked ? 4 : 0) + len) return;
      let payload = buf.slice(off + (masked ? 4 : 0), off + (masked ? 4 : 0) + len);
      if (masked) { const m = buf.slice(off, off + 4); payload = Buffer.from(payload.map((v, i) => v ^ m[i & 3])); }
      buf = buf.slice(off + (masked ? 4 : 0) + len);
      if (op === 8) { sock.end(); return; }
      if (op === 9) { const p = Buffer.concat([Buffer.from([0x8a, payload.length]), payload]); sock.write(p); continue; }
      if (op === 1 || op === 0) { frags.push(payload); if (fin) { const s = Buffer.concat(frags).toString(); frags = []; onMsg(s); } }
    }
  });
  sock.on('close', onClose); sock.on('error', () => {});
}

server.on('upgrade', (req, sock) => {
  if (!req.url.startsWith('/api/coop/ws') || !req.headers['sec-websocket-key']) return sock.destroy();
  const acc = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acc + '\r\n\r\n');
  newClient(sock);
});

/* ---- rooms ---- */
const rooms = {};
const uid = () => crypto.randomBytes(4).toString('hex');
function code() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let c; do { c = Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join(''); } while (rooms[c]); return c; }
const pub = (r) => ({ code: r.code, host: r.host, started: r.started, players: r.players.map((p) => ({ pid: p.pid, name: p.name, role: p.role })) });
const out = (p, o) => { if (!p.sock.destroyed) p.sock.write(frame(JSON.stringify(o))); };
const bcast = (r, o) => r.players.forEach((p) => out(p, o));

function newClient(sock) {
  const me = { pid: uid(), sock, room: null, name: '', role: '' };
  const leave = () => {
    const r = me.room; if (!r) return; me.room = null;
    r.players = r.players.filter((p) => p !== me);
    if (!r.players.length) { delete rooms[r.code]; return; }
    if (r.host === me.pid) r.host = r.players[0].pid;
    bcast(r, { t: 'room', room: pub(r) });
  };
  attach(sock, (s) => {
    let m; try { m = JSON.parse(s); } catch (e) { return; }
    const r = me.room;
    if (m.t === 'ping') return out(me, { t: 'pong' });
    if (m.t === 'create' || m.t === 'join') {
      if (r) return;
      me.name = String(m.name || 'Player').slice(0, 14);
      let room;
      if (m.t === 'create') { room = { code: code(), host: me.pid, players: [], started: false }; rooms[room.code] = room; }
      else {
        room = rooms[String(m.code || '').toUpperCase()];
        if (!room) return out(me, { t: 'err', msg: 'Room not found. Check the code.' });
        if (room.started) return out(me, { t: 'err', msg: 'That game has already started.' });
        if (room.players.length >= 8) return out(me, { t: 'err', msg: 'Room is full.' });
      }
      me.room = room; me.role = ''; room.players.push(me);
      out(me, { t: 'joined', pid: me.pid, code: room.code });
      bcast(room, { t: 'room', room: pub(room) });
    } else if (m.t === 'role' && r && !r.started) {
      if (m.role === 'vendor') {
        /* anyone can take the vendor seat; the previous vendor must choose again */
        r.players.forEach((p) => { if (p.role === 'vendor' && p !== me) p.role = ''; });
        me.role = 'vendor';
      } else if (m.role === 'customer') me.role = 'customer';
      bcast(r, { t: 'room', room: pub(r) });
    } else if (m.t === 'start' && r && r.host === me.pid) {
      const v = r.players.filter((p) => p.role === 'vendor').length, c = r.players.filter((p) => p.role === 'customer').length;
      if (r.players.some((p) => !p.role)) return out(me, { t: 'err', msg: 'Everyone must choose Vendor or Customer first.' });
      if (v !== 1 || c < 1) return out(me, { t: 'err', msg: 'Need exactly 1 vendor and at least 1 customer.' });
      r.started = true; bcast(r, { t: 'start', room: pub(r) });
    } else if (m.t === 'to' && r) {
      const msg = { t: 'msg', from: me.pid, d: m.d };
      if (m.to === 'vendor') r.players.filter((p) => p.role === 'vendor').forEach((p) => out(p, msg));
      else if (m.to === 'customers') r.players.filter((p) => p.role === 'customer' && p !== me).forEach((p) => out(p, msg));
      else r.players.filter((p) => p.pid === m.to).forEach((p) => out(p, msg));
    } else if (m.t === 'leave') leave();
  }, leave);
}

server.listen(PORT, '0.0.0.0', () => {
  console.log('Pani Puri Simulator running (game + co-op server)');
  console.log('  This computer:  http://localhost:' + PORT + '/index.html');
  Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).forEach((i) => console.log('  Friends on Wi-Fi: http://' + i.address + ':' + PORT + '/index.html'));
});
