/* Self-contained local game server: original 3D assets plus turn-by-turn co-op. Node 14+. */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');
const PORT = +process.env.PORT || 3000, ROOT = __dirname;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.ttf': 'font/ttf', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.md': 'text/plain' };
const server = http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(req.url.split('?')[0]); } catch (_) { res.writeHead(400); return res.end('Invalid path'); }
  if (p === '/api/coop/health') { res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); return res.end('{"ok":true}'); }
  if (p === '/') p = '/index.html';
  const f = path.resolve(ROOT, '.' + p);
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(f).pipe(res);
});

/* Small RFC 6455 WebSocket implementation; no npm packages or internet required. */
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
      if (op === 9) { sock.write(Buffer.concat([Buffer.from([0x8a, payload.length]), payload])); continue; }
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

const rooms = {};
const uid = () => crypto.randomBytes(16).toString('hex');
const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const recipes = ['classic', 'mint', 'sweet', 'xspicy'];
const extras = ['noChana', 'noChutney', 'extraChutney', 'extraMasala'];
function code() { let c; do { c = Array.from({ length: 6 }, () => letters[crypto.randomInt(letters.length)]).join(''); } while (rooms[c]); return c; }
const pub = (r) => ({ code: r.code, host: r.host, started: r.started, turn: r.turn, phase: r.phase, finished: r.finished, history: r.history, players: r.players.map(({ pid, name, role, ready, eaten, ended }) => ({ pid, name, role, ready, eaten, ended })) });
const out = (p, o) => { if (!p.sock.destroyed) p.sock.write(frame(JSON.stringify(o))); };
const bcast = (r, o) => r.players.forEach((p) => out(p, o));
const update = (r) => bcast(r, { t: 'room', room: pub(r) });
const vendor = (r) => r.players.find((p) => p.role === 'vendor');
function next(r, pid) {
  const customers = r.players.filter((p) => p.role === 'customer');
  const i = customers.findIndex((p) => p.pid === pid);
  for (let j = 1; j <= customers.length; j++) { const p = customers[(i + j) % customers.length]; if (p && !p.ended && !p.pendingMeal) return p.pid; }
  return null;
}
function newClient(sock) {
  const me = { pid: uid(), sock, room: null, name: '', role: '', ready: false, eaten: 0, ended: false, pendingMeal: false };
  const err = (msg) => out(me, { t: 'err', msg });
  const leave = () => {
    const r = me.room; if (!r) return; me.room = null;
    r.players = r.players.filter((p) => p !== me);
    if (!r.players.length) { delete rooms[r.code]; return; }
    if (r.host === me.pid) r.host = r.players[0].pid;
    if (r.turn === me.pid || !r.turn) { r.turn = next(r, me.pid); r.finished = r.started && !r.players.some((p) => p.role === 'customer' && !p.ended); r.phase = r.finished ? 'finished' : 'ready'; }
    update(r);
  };
  attach(sock, (s) => {
    if (s.length > 8192) return err('Message is too long.');
    let m; try { m = JSON.parse(s); } catch (_) { return; }
    if (!m || typeof m !== 'object') return;
    const r = me.room;
    if (m.t === 'ping') return out(me, { t: 'pong' });
    if ((m.t === 'create' || m.t === 'join') && !r) {
      me.name = String(m.name || '').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 14);
      if (!me.name) return err('Enter your name first.');
      let room;
      if (m.t === 'create') { room = { code: code(), host: me.pid, players: [], started: false, turn: null, phase: 'lobby', current: null, finished: false, history: [] }; rooms[room.code] = room; }
      else { room = rooms[String(m.code || '').toUpperCase()]; if (!room || room.started || room.players.length >= 8) return err('Room not found, already playing, or full. Check the code.'); }
      me.room = room; room.players.push(me);
      out(me, { t: 'joined', pid: me.pid, code: room.code }); update(room);
    } else if (m.t === 'role' && r && !r.started) {
      if (m.role === 'vendor') { r.players.filter((p) => p.role === 'vendor').forEach((p) => { p.role = ''; }); me.role = 'vendor'; }
      else if (m.role === 'customer') me.role = 'customer';
      update(r);
    } else if (m.t === 'start' && r && r.host === me.pid && !r.started) {
      const v = r.players.filter((p) => p.role === 'vendor').length, c = r.players.filter((p) => p.role === 'customer').length;
      if (v !== 1 || c < 1 || r.players.some((p) => !p.role)) return err('Need one vendor and at least one customer. Everyone must choose a role.');
      r.started = true; r.phase = 'ready'; r.turn = next(r, ''); bcast(r, { t: 'start', room: pub(r) });
    } else if (m.t === 'ready' && r && r.started) {
      me.ready = true; update(r);
    } else if (m.t === 'to' && r && r.started && !r.finished) {
      const d = m.d || {}, k = d.k, v = vendor(r);
      if (k === 'snap' && me.role === 'vendor') r.players.filter((p) => p.role === 'customer' && p.ready).forEach((p) => out(p, { t: 'msg', from: me.pid, d }));
      else if (k === 'mv' && me.role === 'customer' && v && Number.isFinite(d.dx) && Number.isFinite(d.dz)) out(v, { t: 'msg', from: me.pid, d: { k: 'mv', dx: Math.max(-1, Math.min(1, d.dx)), dz: Math.max(-1, Math.min(1, d.dz)) } });
      else if (k === 'spawn' && me.pid === r.turn && r.phase === 'ready' && v && v.ready) {
        r.phase = 'walking'; update(r); out(v, { t: 'msg', from: me.pid, d });
      } else if (k === 'order' && me.pid === r.turn && r.phase === 'walking' && v) {
        const lines = d.lines;
        if (!Array.isArray(lines) || lines.length !== 1 || lines[0].qty !== 1 || !recipes.includes(lines[0].recipe)) return err('Order one puri at a time.');
        const one = lines[0]; one.notes = (one.notes || []).filter((x) => extras.includes(x)).slice(0, 4); one.note = String(one.note || '').trim().slice(0, 120);
        r.current = { recipe: one.recipe, note: one.note }; r.phase = 'preparing'; update(r);
        out(v, { t: 'msg', from: me.pid, d: { k: 'order', lines: [one] } });
      } else if (k === 'served' && me.role === 'vendor' && m.to === r.turn && r.phase === 'preparing') {
        const p = r.players.find((x) => x.pid === r.turn); if (!p || !d.res) return;
        d.res.count = 1;
        p.eaten++; p.pendingMeal = true;
        r.history.push({ number: r.history.length + 1, pid: p.pid, name: p.name, recipe: r.current.recipe, next_request: '' });
        r.turn = next(r, p.pid);
        // The plate handoff ends this turn; the next seated guest can order while this guest eats.
        r.phase = 'ready'; r.current = null;
        out(p, { t: 'msg', from: me.pid, d }); update(r);
      } else if (k === 'left' && me.role === 'vendor' && m.to === r.turn && ['walking', 'preparing'].includes(r.phase)) {
        const p = r.players.find((x) => x.pid === r.turn); r.phase = 'ready'; update(r); if (p) out(p, { t: 'msg', from: me.pid, d });
      }
    } else if (m.t === 'turn' && r && r.started && me.role === 'customer' && me.pendingMeal) {
      const finish = !!m.finish || me.eaten >= 6, pref = m.prefs || {};
      if (!finish && !recipes.includes(pref.recipe)) return err('Choose your next puri first.');
      const note = String(pref.note || '').trim().slice(0, 120);
      me.pendingMeal = false; me.ended = finish;
      for (let i = r.history.length - 1; i >= 0; i--) if (r.history[i].pid === me.pid && !r.history[i].next_request) {
        r.history[i].next_request = finish ? 'finished' : pref.recipe + (note ? ' • ' + note : ''); break;
      }
      if (!r.turn) r.turn = next(r, me.pid);
      r.finished = !r.players.some((p) => p.role === 'customer' && !p.ended);
      if (r.finished) r.phase = 'finished';
      const v = vendor(r); if (v) out(v, { t: 'msg', from: me.pid, d: { k: 'eatdone', stars: 5, comment: finish ? 'That was delicious!' : 'Next puri, please!' } });
      update(r);
    } else if (m.t === 'leave') { leave(); }
  }, leave);
}
server.listen(PORT, '0.0.0.0', () => {
  console.log('Pani Puri Simulator running (game + co-op server)');
  console.log('  This computer: http://localhost:' + PORT + '/');
  Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).forEach((i) => console.log('  Friends on Wi-Fi: http://' + i.address + ':' + PORT + '/'));
});