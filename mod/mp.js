// NACHTBAHN mod, multiplayer: up to four riders on one road. One player hosts, the others are connected straight to that PC.
// The road is the same for everyone in the game itself. The host's game moves the traffic, every game moves its own bike.
(() => {
  const NB = window.NB, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), MAX = 4, VERSION = 1, now = () => performance.now();
  const num = (x, a, b) => typeof x == 'number' && x >= a && x <= b, r2 = x => Math.round(x * 100) / 100;
  const clean = x => String(x ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, 16) || 'Rider';
  const COLOUR = ['#ff7a45', '#4fb3ff', '#7ddc6a', '#ffd84a'], EMOTE = ['👋', '👍', '😂', '🔥'], RIDE = 1, BRAKE = 2, CRASH = 4;

  // ---- another rider: the last thing heard, carried on to now, and eased so late packets do not jerk ----
  class Rider {
    constructor(id, name) { Object.assign(this, { id, name, on: false, s: 0, u: 0, v: 0, vu: 0, lean: 0, flags: 0, bike: 'harz', at: -1e9, last: 0, fresh: true, mp: true, end: 0 }) }
    // x: road, side, speed, side speed, lean, flags. age: how old the news already is, in ms
    hear(x, age, t = now()) {
      if (!Array.isArray(x) || !num(x[0], -100, 1e8) || !num(x[1], -60, 60) || !num(x[2], 0, 150) || !num(x[3], -60, 60) || !num(x[4], -2, 2) || !num(x[5], 0, 7)) return false;
      const at = t - clamp(age, 0, 5000); if (at < this.at - 250) return false; this.at = at; [this.S, this.U, this.v, this.vu, this.L, this.flags] = x;
      const on = !!(this.flags & RIDE); if (on && !this.on) { this.fresh = true; this.since = t } this.on = on; return true;
    }
    tick(t = now()) {
      const dt = clamp((t - this.last) / 1000, 0, .1); this.last = t; if (t - this.at > 4000) this.on = false; if (!this.on) return;
      const old = clamp((t - this.at) / 1000, 0, .6), s = this.S + this.v * old, u = this.U + this.vu * Math.min(old, .15);
      if (this.fresh || Math.abs(s - this.s) > 40) { this.s = s; this.u = u; this.lean = this.L; this.fresh = false; return }
      const k = 1 - Math.exp(-dt * 8); this.s += this.v * dt; this.s += (s - this.s) * k; this.u += (u - this.u) * k; this.lean += (this.L - this.lean) * k;
    }
    get brk() { return !!(this.flags & BRAKE) }
  }
  // metres of road between two riders as text
  const gap = d => Math.abs(d) < 8 ? 'beside you' : (d > 0 ? '+' : '−') + (Math.abs(d) < 995 ? Math.round(Math.abs(d) / 5) * 5 + ' m' : (Math.abs(d) / 1000).toFixed(1) + ' km');
  const clock = ms => { const c = Math.round(ms / 10); return `${Math.floor(c / 6000)}:${(c % 6000 / 100).toFixed(2).padStart(5, '0')}` };
  // extra push in m/s² behind another bike, strongest close behind, none beside it or far away
  const draft = (me, riders) => {
    let k = 0; if (me.v > 22) for (const r of riders) { const d = r.s - me.s, side = Math.abs(r.u - me.u); if (r.on && r.v > 20 && d > 3 && d < 32 && side < 1.4) k = Math.max(k, (1 - d / 40) * (1 - side / 1.8)) }
    return 1.6 * k;
  };

  const mp = NB.mp = {
    Rider, gap, clock, draft, clean, on: false, host: false, id: 0, name: 'Rider', code: '', riders: [], page: false, race: null, pull: 0, strip: [],
    game: null, // set by the game bundle: X, mode(), warp() and so on
  };
  const G = () => mp.game, riding = () => !!G() && ['ride', 'crash'].includes(G().mode()) && !G().trial(), awake = () => now() - seen < 1000; let seen = -1e9; // seen: the last picture, none come while the window is minimised
  const riders = () => mp.riders.filter(r => r.on), hosting = () => mp.on && mp.host && riders().length > 0;

  // ---- traffic ----
  let h = null, raw = null, lastCars = -1e9, net = false, count = { t: -1, n: [] }; const known = new Map(), quiet = []; // quiet: places this guest just cleared
  const near = (d, back = 300) => d > -back && d < 1000;
  mp.wrap = x => {
    h = x; raw = { clear: x.clear, reset: x.reset, spawn: x.spawn };
    x.clear = function (s, a, b) { raw.clear.call(x, s, a, b); if (net) { quiet.push({ lo: s - a, hi: s + b, t: now() + 400 }); tell({ t: 'clear', s: r2(s), a: Math.min(a, 100), b: Math.min(b, 230) }) } };
    // a car that comes into being out of one rider's sight must not do so in front of another
    x.spawn = function (car, t, n = null) {
      const ok = raw.spawn.call(x, car, t, n); if (!ok || n != null || !hosting()) return ok;
      for (const r of [G().X, ...riders()]) { const d = car.s - r.s; if (r.s !== t.s && d > -150 && d < 560) { car.on = false; car.s = -1e4; car.cool = .5; return false } } return ok;
    };
    x.reset = function (s) { if (hosting() && !x.fix) return fill(s, 90); if (!x.fix) x.list.length = Math.min(x.list.length, x.n0); return raw.reset.call(x, s) };
  };
  const slots = () => { while (h.list.length < h.n0 * MAX) h.list.push(h.blank(h.list.length)) };
  // new cars ahead of s, in free slots, as at the start of a ride
  function fill(s, from, n = 18) { slots(); let k = 0; for (const c of h.list) if (!c.on && k < n) raw.spawn.call(h, c, { s, v: 22 }, s + from + 760 / n * k++ + Math.random() * 18) }
  mp.traffic = () => h?.list; // for tests
  // whom the cars have to look out for
  mp.near = list => hosting() && !h.fix ? (G().mode() == 'pause' ? [] : list).concat(riders()) : list;
  // which rider a car belongs to: everyone has cars around, riders close together share them
  mp.anchor = (car, me) => {
    if (!hosting() || h.fix) return me; const all = [me, ...riders()];
    if (car.on) { let best = me, k = 1e9; for (const r of all) { const d = car.s - r.s, q = d < 0 ? -d * 3.4 : d; if (q < k) { k = q; best = r } } return best }
    const t = now(); if (t - count.t > 200) count = { t, n: all.map(r => h.list.reduce((n, c) => n + +(c.on && near(c.s - r.s)), 0)) };
    let i = 0; count.n.forEach((n, j) => { if (n < count.n[i]) i = j }); const r = all[i] || me; return { s: r.s, u: r.u, v: r.v, down: r.down || count.n[i] >= h.n0 };
  };
  // the cars the game is to move itself: all, or none while the host's cars are shown
  mp.cars = (x, dt, me) => {
    if (hosting() && !x.fix) { slots(); return x.list }
    const want = mp.on && !mp.host && riding() && !x.fix && now() - lastCars < 2000;
    if (want != net) {
      net = want; known.clear();
      if (net) { slots(); for (const c of x.list) { c.on = false; c.s = -1e4 } tell({ t: 'sight' }) } else if (!x.fix) { x.list.length = x.n0; raw.reset.call(x, me.s) }
    }
    if (!net) { if (!x.fix && x.list.length > x.n0) { x.list.sort((a, b) => Math.abs(a.s - me.s) - Math.abs(b.s - me.s)); x.list.length = x.n0; x.list.forEach((c, i) => c.id = i) } return x.list }
    const t = now(), k = 1 - Math.exp(-dt * 5); for (const c of x.list) {
      if (!c.on) continue; if (t - c.heard > 900) { c.on = false; c.s = -1e4; continue }
      c.S += c.v * dt; c.U += c.vu * dt; c.s += c.v * dt; c.u += c.vu * dt; c.s += (c.S - c.s) * k; c.u += (c.U - c.u) * k; c.age += dt; c.brk = Math.max(0, c.brk - dt); x.sway(c, dt, false);
    } return [];
  };
  const look = c => [c.kind, c.body[1], c.hl, c.hw, c.col, c.car, c.look, c.dark ? 1 : 0];
  function sendCars(p) {
    const r = p.rider, list = h.list.filter(c => c.on && near(c.s - r.s, 150)).sort((a, b) => Math.abs(a.s - r.s) - Math.abs(b.s - r.s)).slice(0, 30), looks = [];
    for (const c of list) if (p.looks.get(c.id) !== c.look) { p.looks.set(c.id, c.look); looks.push([c.id, ...look(c)]) }
    if (looks.length) say(p, { t: 'looks', l: looks }); fast(p, { c: list.map(c => [c.id, c.look, r2(c.s), r2(c.u), r2(c.v), r2(c.vu), c.blink, c.brk > 0 ? 1 : 0]) });
  }
  function takeLooks(l) {
    if (!Array.isArray(l)) return; const list = (a, n) => Array.isArray(a) && a.length >= n && a.length < 12 && a.every(x => typeof x == 'number' && isFinite(x));
    for (const x of l.slice(0, 100)) {
      if (!Array.isArray(x)) continue; const [i, kind, form, hl, hw, col, car, id, dark] = x, body = G().body(form);
      if (body && num(i, 0, 200) && ['sedan', 'van', 'truck', 'semi'].includes(kind) && num(hl, .5, 15) && num(hw, .3, 3) && list(col, 3) && list(car, 3) && num(id, 0, 1e6)) known.set(i, { kind, body, hl, hw, col, car, look: id, dark: !!dark });
    }
  }
  function takeCars(l, age) {
    if (!Array.isArray(l) || !h) return; const t = now(); lastCars = t; if (!net) return; while (quiet.length && quiet[0].t < t) quiet.shift();
    for (const x of l.slice(0, 40)) {
      const [i, id, s, u, v, vu, blink, brk] = Array.isArray(x) ? x : [], k = known.get(i), c = h.list[i];
      if (!c || !k || k.look !== id || !num(s, -1e4, 1e8) || !num(u, -40, 60) || !num(v, 0, 120) || !num(vu, -30, 30)) continue;
      const S = s + v * age / 1000, me = G().X.s; if (quiet.some(q => S > q.lo && S < q.hi)) continue;
      if (!c.on || c.look !== id) Object.assign(c, h.blank(c.id), k, { on: true, s: S, u, la: 0, pd: S > me ? 1 : -1, age: Math.abs(S - me) > 500 ? 0 : 2, rl: undefined, rough: undefined });
      if (Math.abs(S - c.s) > 30) c.s = S; c.S = S; c.U = u; c.v = v; c.vu = vu; c.blink = blink === -1 || blink === 1 ? blink : 0; if (brk) c.brk = .3; c.heard = t;
    }
  }

  // ---- connection ----
  const api = window.nbmod, peers = new Map(); let link = null, trying = null, state = ''; // peers: the host's guests; link: the guest's way to the host
  const ICE = { iceServers: [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }] };
  const put = (ch, x) => { try { if (ch?.readyState == 'open' && ch.bufferedAmount < 262144) ch.send(JSON.stringify(x)) } catch {} }, say = (p, x) => put(p?.sure, x), fast = (p, x) => put(p?.quick, x);
  const all = (x, but) => { for (const p of peers.values()) if (p.id && p !== but) say(p, x) }, tell = x => mp.host ? null : say(link, x); // tell: guest to host
  const gathered = pc => new Promise(r => { if (pc.iceGatheringState == 'complete') return r(); const t = setTimeout(r, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState == 'complete') { clearTimeout(t); r() } }) });
  // both ends of one connection: 'sure' for what must arrive, 'quick' for positions
  function wire(p, take, gone) {
    const pc = p.pc; Object.assign(p, { n: 0, sec: 0, rtt: 60, born: now(), gone });
    const on = (ch, f) => { ch.onmessage = e => {
      const t = Math.floor(now() / 1000); if (t != p.sec) { p.sec = t; p.n = 0 } if (++p.n > 900) return gone(); if (p.n > 300 || typeof e.data != 'string' || e.data.length > 30000) return;
      let m; try { m = JSON.parse(e.data) } catch { return } p.heard = now(); if (m && typeof m == 'object') f(m);
    } };
    p.hook = ch => {
      if (ch.label == 'quick') { p.quick = ch; return on(ch, m => take(p, m, true)) } if (ch.label != 'sure') return; p.sure = ch;
      on(ch, m => m.t == 'ping' ? say(p, { t: 'pong', x: m.x }) : m.t == 'pong' ? num(m.x, 0, now()) && (p.rtt = p.rtt * .7 + Math.min(1000, now() - m.x) * .3) : take(p, m, false)); ch.onclose = gone; ch.onopen = () => p.ready?.();
    };
    pc.ondatachannel = e => p.hook(e.channel); pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) gone() };
  }
  const shut = p => { if (!p) return; p.dead = true; try { p.pc.close() } catch {} };

  async function startHost() {
    leave(); mp.name = keepName(); state = 'Opening…'; draw(); const code = await api?.mp({ op: 'host' }); if (!code) { state = 'Hosting did not start. Please try again.'; return draw() }
    Object.assign(mp, { on: true, host: true, id: 1, code }); state = ''; draw();
  }
  async function takeOffer(cid, sdp) {
    if (!mp.host || !mp.on) return; const was = peers.get(cid); if (was) return was.answer && api.mp({ op: 'answer', cid, sdp: was.answer }); if (peers.size > 8) return;
    const p = { cid, pc: new RTCPeerConnection(ICE), looks: new Map(), name: '', id: 0 }; peers.set(cid, p);
    wire(p, fromGuest, () => {
      if (peers.get(cid) !== p) return; peers.delete(cid); shut(p); if (!p.id) return;
      mp.riders = mp.riders.filter(r => r !== p.rider); all({ t: 'left', id: p.id }); toast(`${p.name} left`); left(p.id); roster();
    });
    setTimeout(() => { if (!p.id) p.gone() }, 25000);
    try { await p.pc.setRemoteDescription({ type: 'offer', sdp }); await p.pc.setLocalDescription(await p.pc.createAnswer()); await gathered(p.pc); p.answer = p.pc.localDescription.sdp; api.mp({ op: 'answer', cid, sdp: p.answer }) } catch { p.gone() }
  }
  async function join(text) {
    const name = keepName(); leave(); mp.name = name; const code = String(text).toUpperCase().replace(/[\s-]/g, ''); if (code.length != 8) { state = 'An invite code has 8 letters and digits.'; return draw() }
    const pc = new RTCPeerConnection(ICE), cid = crypto.randomUUID(), p = trying = { pc, cid }; state = 'Looking for your friend…'; draw();
    wire(p, fromHost, () => {
      if (p.dead) return; const inside = mp.on && link === p; shut(p); if (link === p) link = null; if (trying === p) trying = null; api?.mp({ op: 'stop' });
      const why = p.said || (inside ? 'The connection to the host has ended.' : 'No connection. Check the code, and that your friend is still hosting. Some networks, like mobile data, do not allow direct connections.');
      if (inside) { stop(); toast(why) } state = why; draw();
    });
    p.hook(pc.createDataChannel('sure')); p.hook(pc.createDataChannel('quick', { ordered: false, maxRetransmits: 0 }));
    p.ready = () => { state = 'Found. Connecting…'; draw(); say(p, { t: 'hello', v: VERSION, name: mp.name }) }; setTimeout(() => { if (trying === p) p.gone() }, 35000);
    try { await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); if (p.dead) return; if (!await api.mp({ op: 'join', code, cid, sdp: pc.localDescription.sdp })) { p.said = 'This is not a valid invite code.'; p.gone() } } catch { p.gone() }
  }
  function leave() {
    if (mp.on && !mp.host) tell({ t: 'bye' }); if (mp.host) all({ t: 'end' }); const l = link || trying, old = [...peers.values()]; link = trying = null; peers.clear(); if (l) l.dead = true;
    setTimeout(() => { shut(l); old.forEach(shut) }, 150); api?.mp({ op: 'stop' }); stop(); // a moment for the goodbye to go out
  }
  function stop() { Object.assign(mp, { on: false, host: false, id: 0, code: '', riders: [], race: null, pull: 0 }); lastCars = -1e9; state = ''; big(''); board(); phone(); draw() }
  const roster = () => { all({ t: 'who', l: [[1, mp.name], ...mp.riders.map(r => [r.id, r.name])] }); draw() };

  // ---- what the host hears from a guest: never trusted, always checked ----
  function fromGuest(p, m, quick) {
    if (!p.id) {
      const no = why => { say(p, { t: 'no', why }); setTimeout(p.gone, 500) }; if (quick || m.t != 'hello') return; if (m.v !== VERSION) return no('You and your friend need the same version of the mod.');
      const id = [2, 3, 4].find(i => !mp.riders.some(r => r.id == i)); if (!id) return no('This ride is full. It has room for 4 players.');
      p.id = id; p.name = clean(m.name); p.rider = new Rider(id, p.name); mp.riders.push(p.rider); say(p, { t: 'in', id }); roster(); toast(`${p.name} joined`); return tone(660, .1);
    }
    const r = p.rider;
    if (quick) {
      if (!m.r) return; const was = r.on; r.hear(m.r, p.rtt / 2); if (typeof m.b == 'string') r.bike = m.b.slice(0, 12);
      if (r.on && !was) setTimeout(() => { if (r.on && h && !h.fix && hosting() && ![G().X, ...riders()].some(o => o !== r && Math.abs(o.s - r.s) < 600)) fill(r.s, 120) }, 1200); return; // someone far away gets cars at once
    }
    if (m.t == 'bye') p.gone(); else if (m.t == 'sight') p.looks.clear();
    else if (m.t == 'horn' || m.t == 'emote') { if (now() - (p.noise || -1e9) < 180 || m.t == 'emote' && !num(m.e, 0, 3)) return; p.noise = now(); const x = { t: m.t, id: p.id, e: m.e }; all(x, p); noise(x) }
    else if (m.t == 'clear') { if (h && !h.fix && r.on && num(m.s, 0, 1e8) && num(m.a, 0, 100) && num(m.b, 0, 230) && Math.abs(m.s - r.s) < 400) raw.clear.call(h, m.s, m.a, m.b) }
    else if (m.t == 'fin') finish(p.id, m.ms);
  }
  function fromHost(p, m, quick) {
    if (quick) {
      if (link !== p) return; if (Array.isArray(m.r)) for (const x of m.r.slice(0, 3)) { const r = Array.isArray(x) && mp.riders.find(r => r.id === x[0]); if (r && num(x[1], 0, 5000)) { r.hear(x[2], x[1] + p.rtt / 2); if (typeof x[3] == 'string') r.bike = x[3].slice(0, 12) } }
      if (m.c && G()) takeCars(m.c, p.rtt / 2); return;
    }
    if (m.t == 'no') { p.said = String(m.why).slice(0, 120); return p.gone() }
    if (m.t == 'in' && trying === p && num(m.id, 2, 4)) { trying = null; link = p; api.mp({ op: 'stop' }); Object.assign(mp, { on: true, host: false, id: m.id }); state = ''; draw(); toast('Connected'); return tone(660, .1) }
    if (link !== p) return;
    if (m.t == 'who' && Array.isArray(m.l)) {
      const old = mp.riders; mp.riders = m.l.slice(0, MAX).filter(x => Array.isArray(x) && num(x[0], 1, 4) && x[0] !== mp.id).map(([id, n]) => old.find(r => r.id == id) || new Rider(id, clean(n)));
      for (const r of mp.riders) if (!old.includes(r) && old.length) toast(`${r.name} joined`); draw();
    } else if (m.t == 'left') { const r = mp.riders.find(r => r.id === m.id); if (r) { toast(`${r.name} left`); mp.riders = mp.riders.filter(x => x !== r); left(r.id) } draw() }
    else if (m.t == 'end') p.gone(); else if (m.t == 'looks') G() && takeLooks(m.l); else if (m.t == 'horn' || m.t == 'emote') noise(m);
    else if (m.t == 'race' && num(m.s, 0, 1e8) && num(m.len, 500, 50000) && Array.isArray(m.ids)) begin(m.s, m.len, m.ids.filter(i => num(i, 1, 4)).slice(0, MAX), p.rtt / 2);
    else if (m.t == 'done' && mp.race && num(m.id, 1, 4) && num(m.ms, 0, 1e8)) { mp.race.done.set(m.id, m.ms); board() } else if (m.t == 'over') endRace();
  }

  // ---- race ----
  // the host starts it a little ahead of everybody, on an empty piece of road
  mp.startRace = km => {
    if (!mp.on || !mp.host || G()?.trial() || !['ride', 'crash', 'pause'].includes(G()?.mode())) return toast('Start a free ride first, then start the race.'); const list = riders(), len = clamp(km, 1, 20) * 1000;
    const s = Math.ceil((Math.max(G().X.s, ...list.map(r => r.s)) + 500) / 100) * 100, ids = [1, ...list.map(r => r.id)]; all({ t: 'race', s, len, ids }); begin(s, len, ids, 0);
    for (const c of h.list) { c.on = false; c.s = -1e4 } if (hosting()) fill(s, 260); else raw.reset.call(h, s + 170);
  };
  function begin(s, len, ids, late) {
    const slot = ids.indexOf(mp.id), g = G(); if (!g) return; const mine = slot >= 0 && !g.trial() && ['ride', 'crash', 'pause'].includes(g.mode());
    mp.race = { s, len, ids, go: now() + 5000 - late, done: new Map(), mine, lamp: 9, sent: false }; if (mine) { closeAll(); g.warp(s, 1.4 + slot * 1.6, 0) } board();
  }
  const finish = (id, ms) => { const r = mp.race; if (!r || r.over || !num(ms, r.len * 9, 1e8) || !r.ids.includes(id) || r.done.has(id)) return; r.done.set(id, ms); r.first ||= now(); all({ t: 'done', id, ms }); board(); check() };
  const check = () => { const r = mp.race; if (mp.host && r && !r.over && (r.ids.every(i => r.done.has(i)) || r.first && now() - r.first > 90000)) { all({ t: 'over' }); endRace() } };
  const endRace = () => { const r = mp.race; if (!r || r.over) return; r.over = now(); board() }, left = id => { if (mp.race && !mp.race.over) { mp.race.ids = mp.race.ids.filter(i => i != id); check(); board() } };
  // true while the bike has to stand at the line
  mp.hold = () => { const r = mp.race; return !!r && r.mine && !r.over && now() < r.go };
  function runRace() {
    const r = mp.race; if (!r) return; const t = now(), n = Math.ceil((r.go - t) / 1000);
    if (r.mine && n > 3 && r.lamp == 9) { r.lamp = 8; big('Get ready') } else if (r.mine && n >= 0 && n <= 3 && n != r.lamp && r.lamp > 0) { r.lamp = n; tone(n ? 440 : 784, n ? .12 : .4); big(n ? String(n) : 'GO'); if (!n) setTimeout(() => big(''), 900) }
    if (r.mine && !r.sent && !r.over && t > r.go && riding() && G().X.s >= r.s + r.len) { r.sent = true; const ms = Math.round(t - r.go); tone(1046, .5); if (mp.host) finish(1, ms); else { r.done.set(mp.id, ms); tell({ t: 'fin', ms }) } board() }
    if (mp.host) check(); if (r.over && t - r.over > 15000 || t - r.go > 1.8e6) { mp.race = null; big(''); board() }
  }

  // ---- called by the game ----
  let wasRiding = false, carsAt = 0, ping = 0, slow = 0; const wear = [];
  // once per picture: moves the others and the name tags. o: the camera's place in the world, me: the player's bike
  mp.frame = (o, me, cam, hidden) => {
    const t = seen = now(); if (!mp.on) return tagsOff(0); spots.length = 0; for (const r of mp.riders) r.tick(t); runRace(); mp.riders.forEach((r, i) => tag(i, r, o, me, cam, hidden)); tagsOff(mp.riders.length);
  };
  // the rider drawn by bike i, or null
  mp.show = i => { const r = mp.on && riding() && mp.riders[i]; if (!r || !r.on) return null; if (wear[i] != r.bike) { wear[i] = r.bike; G().paint(i, r.bike) } return r };
  // slipstream, as an extra change of speed for this step
  mp.push = (X, dt) => { if (!mp.on || !riding()) return 0; mp.pull += (draft(X, mp.riders) - mp.pull) * Math.min(1, dt * 3); return X.thr > .3 && X.brk < .05 ? mp.pull * X.thr * dt : 0 };
  // n: 'horn' or the number of an emote
  let beep = -1e9; mp.key = n => {
    if (!mp.on || !riding()) return false; if (now() - beep < 350) return true; beep = now(); const m = n == 'horn' ? { t: 'horn' } : { t: 'emote', e: n };
    if (n == 'horn') noise({ ...m, id: mp.id }); else toast(EMOTE[n]); mp.host ? all({ ...m, id: 1 }) : tell(m); return true;
  };
  function every() {
    if (!mp.on || !G()) return; const t = now(), X = G().X, on = riding() && awake();
    if (on && !wasRiding && !mp.race?.mine) setTimeout(() => { const r = riders()[0]; if (r && riding() && !mp.race?.mine && !(r.id > mp.id && now() - r.since < 4000)) { /* of two who start together only one jumps */ r.tick(); if (Math.abs(r.s - X.s) > 300) beside(r) } }, 400); wasRiding = on;
    const mine = [r2(X.s), r2(X.u), r2(clamp(X.v, 0, 150)), r2(X.v * Math.sin(X.psi || 0)), r2(X.lean), (on ? RIDE : 0) | (X.brk > .1 ? BRAKE : 0) | (G().mode() == 'crash' ? CRASH : 0)], bike = G().bike();
    if (mp.host) { for (const p of peers.values()) if (p.id) fast(p, { r: [[1, 0, mine, bike], ...mp.riders.filter(r => r.id != p.id && r.S !== undefined && t - r.at < 4500).map(r => [r.id, Math.round(Math.max(0, t - r.at)), [r.S, r.U, r.v, r.vu, r.L, r.flags], r.bike])] }) } else fast(link, { r: mine, b: bike });
    if (mp.host && h && !h.fix && t - carsAt > 80 && awake() && ['ride', 'crash', 'pause', 'menu'].includes(G().mode())) { carsAt = t; for (const p of peers.values()) if (p.id && p.rider.on) { p.rider.tick(t); sendCars(p) } }
    if (t - ping > 1000) { ping = t; for (const p of mp.host ? [...peers.values()] : [link]) if (p) { say(p, { t: 'ping', x: t }); if (t - (p.heard || p.born) > 12000 && (p.id || !mp.host)) p.gone() } }
    if (t - slow > 400) { slow = t; phone(); board(); if (mp.page) draw() }
  }
  const beside = r => { r.tick(); G().warp(Math.max(60, r.s - 22), clamp(r.u > 3.7 ? r.u - 2.4 : r.u + 2.4, 1.2, 9), clamp(r.v, 14, 70)); toast(`You ride with ${r.name}`) };
  mp.goTo = id => { const r = mp.riders.find(r => r.id === id); if (!r?.on) return; if (G().trial() || !['ride', 'crash', 'pause'].includes(G().mode())) return toast('Start a free ride first.'); closeAll(); beside(r) };

  // ---- sounds, names, boards ----
  const tone = (f, d, k = .14) => G()?.tone(f, d, k);
  function noise(m) {
    const me = m.id === mp.id, r = mp.riders.find(r => r.id === m.id); if (!me && !r) return; const far = me || !G() ? 0 : r.on ? Math.abs(r.s - G().X.s) : 1e9, k = clamp(1 - far / 400, 0, 1);
    if (m.t == 'horn') { if (k > 0 && riding()) { tone(392, .42, .16 * k); tone(494, .42, .13 * k) } if (r) r.horn = now() } else if (num(m.e, 0, 3) && r) { r.emote = EMOTE[m.e]; r.emoteAt = now(); if (far > 250) toast(`${r.name} ${r.emote}`) }
  }
  const el = (tag, css, text) => { const e = document.createElement(tag); if (css) e.className = css; if (text !== undefined) e.textContent = text; return e };
  const tags = [], spots = []; let layer, bigE, boardE, toastE, pageE, toastT = 0;
  const tagsOff = n => { for (let i = n; i < tags.length; i++) if (tags[i]) tags[i].style.display = 'none' };
  function tag(i, r, o, me, cam, hidden) {
    const e = tags[i] ||= layer.appendChild(el('div', 'tag')), d = r.s - me.s, off = () => { e.style.display = 'none' }; if (hidden || !riding() || !r.on || d < -2 || d > 900) return off();
    const p = G().at(r.s, r.u); p.x -= o.x; p.y += 1.95 - o.y; p.z -= o.z; p.project(cam); if (p.z > 1 || Math.abs(p.x) > 1.1 || Math.abs(p.y) > 1.2) return off();
    const b = G().canvas.getBoundingClientRect(), x = b.left + (p.x + 1) / 2 * b.width; let y = b.top + (1 - p.y) / 2 * b.height; for (const q of spots) if (Math.abs(q.x - x) < 170 && Math.abs(q.y - y) < 32) y = q.y - 32; spots.push({ x, y }); /* names never cover each other */ e.style.display = 'block'; e.style.opacity = d > 500 ? .55 : .95; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    const text = (now() - (r.emoteAt ?? -1e9) < 2500 ? r.emote + ' ' : '') + (now() - (r.horn ?? -1e9) < 700 ? '📣 ' : '') + r.name + (d > 25 ? '  ' + gap(d) : ''); if (e.textContent != text) { e.textContent = text; e.style.setProperty('--c', COLOUR[r.id - 1]) }
  }
  const big = t => { if (bigE) bigE.textContent = t }, toast = t => { if (!toastE) return; toastE.textContent = t; toastE.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastE.classList.remove('on'), 2600) };
  const nameOf = id => id === mp.id ? mp.name : mp.riders.find(r => r.id === id)?.name || 'Rider';
  // race places: who has finished by time, the rest by road
  mp.places = () => { const r = mp.race; if (!r) return []; const at = id => id === mp.id ? G()?.X.s ?? 0 : mp.riders.find(x => x.id === id)?.s ?? 0; return [...r.ids].sort((a, b) => (r.done.get(a) ?? 1e9) - (r.done.get(b) ?? 1e9) || at(b) - at(a)).map(id => ({ id, ms: r.done.get(id), left: Math.max(0, r.s + r.len - at(id)) })) };
  function board() {
    if (!boardE) return; const r = mp.race; boardE.style.display = r && mp.on ? 'block' : 'none'; if (!r) return; boardE.replaceChildren(el('b', '', r.over ? 'Result' : `Race, ${r.len / 1000} km`));
    mp.places().forEach((p, i) => { const l = el('div', p.id === mp.id ? 'me' : ''), n = el('i', '', `${i + 1}`); n.style.color = COLOUR[p.id - 1]; l.append(n, el('span', '', nameOf(p.id)), el('em', '', p.ms ? clock(p.ms) : r.over ? 'not finished' : `${(p.left / 1000).toFixed(1)} km`)); boardE.append(l) });
  }
  // the line with the others on the phone at the handlebar
  const phone = () => { mp.strip = mp.on ? mp.riders.map(r => ({ name: r.name, colour: COLOUR[r.id - 1], gap: r.on && riding() ? gap(r.s - G().X.s) : 'not riding' })) : []; NB.repaint?.() };

  // ---- the Multiplayer page ----
  const KEEP = 'nachtbahn.mod.rider'; let saved = ''; try { saved = localStorage.getItem(KEEP) || '' } catch {}
  const keepName = () => { const n = clean(pageE?.querySelector('#mpname')?.value ?? saved); saved = n; try { localStorage.setItem(KEEP, n) } catch {} return n };
  const css = `#mp{position:fixed;inset:0;z-index:99990;display:none;background:#05070afa;font:18px Bahnschrift,"DIN Alternate","Segoe UI",sans-serif;color:#dfe6ec;overflow:auto}#mp.on{display:block}
  #mp .in{max-width:640px;margin:7vh auto 5vh 5vw}#mp h2{font-size:38px;font-weight:600;margin:0 0 8px}#mp p{color:#a9b6c1;margin:8px 0 14px;line-height:1.4}#mp label{display:block;color:#a9b6c1;font-size:15px;margin:16px 0 6px}
  #mp input{background:#11161c;border:1px solid #4a5a67;color:#fff;font:inherit;font-size:20px;padding:9px 12px;width:260px;margin:0 10px 8px 0;user-select:text}#mp input:focus{outline:2px solid #e0452f}#mp #mpcode{letter-spacing:.12em;text-transform:uppercase}
  #mp button{background:none;border:0;border-left:3px solid #e0452f88;color:#dfe6ec;font:inherit;font-size:20px;padding:9px 16px;margin:0 10px 8px 0;cursor:pointer}#mp button:hover,#mp button:focus-visible{background:#e0452f;color:#fff;outline:0}
  #mp .code{font-size:46px;letter-spacing:.14em;color:#fff;margin:0 0 6px;user-select:text}#mp .state{color:#f0b48a}#mp .state:empty{display:none}#mp .who div{display:flex;align-items:center;gap:12px;min-height:42px}#mp .who span{min-width:190px}#mp .who em{font-style:normal;color:#a9b6c1;min-width:110px}#mp .who button{margin:0;font-size:16px;padding:6px 12px}
  #mplay{position:fixed;inset:0;z-index:99995;pointer-events:none;overflow:hidden;font:600 17px Bahnschrift,"DIN Alternate","Segoe UI","Segoe UI Emoji",sans-serif;color:#fff}
  #mplay .tag{position:absolute;left:0;top:0;white-space:pre;padding:2px 9px;background:#05070a99;border-bottom:2px solid var(--c,#fff);display:none}
  #mplay .big{position:absolute;left:0;right:0;top:20vh;text-align:center;font-size:88px;text-shadow:0 2px 24px #000}#mplay .note{position:absolute;left:50%;top:9vh;transform:translateX(-50%);background:#05070acc;padding:8px 18px;font-size:20px;opacity:0;transition:opacity .25s}#mplay .note.on{opacity:1}
  #mplay .board{position:absolute;left:2.5vw;top:5vh;background:#05070a99;padding:10px 14px;min-width:230px;display:none}#mplay .board b{display:block;color:#c7d1d9;font-size:15px;margin-bottom:4px}#mplay .board div{display:flex;gap:10px;line-height:1.6}#mplay .board i{font-style:normal;width:16px}#mplay .board span{flex:1}#mplay .board em{font-style:normal;color:#c7d1d9}#mplay .board .me span{text-decoration:underline}`;
  let km = 5, shape = '', back = false;
  const place = r => !r.on ? 'not riding' : G() && !G().trial() && ['ride', 'crash', 'pause'].includes(G().mode()) ? gap(r.s - G().X.s) : 'riding';
  function draw() {
    if (!pageE) return; const sig = JSON.stringify([mp.on, mp.host, mp.code, state, !!trying, km, !!mp.race && !mp.race.over, mp.riders.map(r => [r.id, r.name, r.on])]);
    if (sig == shape) { for (const r of mp.riders) { const e = pageE.querySelector(`[data-gap="${r.id}"]`), t = place(r); if (e && e.textContent != t) e.textContent = t } return } shape = sig;
    const focus = document.activeElement?.dataset?.f, typed = pageE.querySelector('#mpcode')?.value || '', name = pageE.querySelector('#mpname')?.value ?? saved, box = el('div', 'in'), b = (f, text, act) => { const e = el('button', '', text); e.dataset.f = f; e.onclick = act; return e };
    const field = (id, label, value, hint, max) => { const l = el('label', '', label), i = el('input'); l.htmlFor = i.id = i.dataset.f = id; i.maxLength = max; i.value = value; i.placeholder = hint; i.autocomplete = 'off'; i.spellcheck = false; box.append(l, i); return i }; box.append(el('h2', '', 'Multiplayer'));
    if (!mp.on) {
      box.append(el('p', '', 'Ride together with up to 3 friends. One of you hosts on this PC and gives the code to the others. Everyone needs this mod.')); field('mpname', 'Your name', name, 'Rider', 16); box.append(el('br'), b('host', 'Host a ride', startHost));
      const c = field('mpcode', 'Invite code from a friend', typed, 'ABCD-EFGH', 12); box.append(b('join', 'Join', () => join(c.value))); if (trying) box.append(b('stop', 'Cancel', leave)); const s = el('p', 'state', state); s.setAttribute('role', 'status');
      box.append(s, el('p', '', 'Give the code to friends only: the PCs connect directly, so players can find out each other’s IP address. To meet, both PCs use public servers. Those see your IP address too, but never the code.'));
    } else {
      if (mp.host) box.append(el('label', '', 'Invite code for your friends'), el('div', 'code', mp.code.slice(0, 4) + '-' + mp.code.slice(4)), b('copy', 'Copy code', async () => toast(await api.mp({ op: 'copy' }) ? 'Code copied' : 'Please type the code')));
      box.append(el('label', '', `Riders, ${mp.riders.length + 1} of ${MAX}`)); const who = el('div', 'who'), row = (id, n, g) => { const d = el('div'), s = el('span', '', n), m = el('em', '', g); s.style.color = COLOUR[id - 1]; d.append(s, m); who.append(d); return d }; row(mp.id, mp.name + ' (you)', mp.host ? 'host' : '');
      for (const r of mp.riders) {
        const d = row(r.id, r.name, place(r)); d.querySelector('em').dataset.gap = r.id; if (r.on) d.append(b('go' + r.id, 'Ride to', () => mp.goTo(r.id)));
        if (mp.host) d.append(b('kick' + r.id, 'Remove', () => { const p = [...peers.values()].find(p => p.id == r.id); if (p) { say(p, { t: 'no', why: 'The host removed you from the ride.' }); setTimeout(p.gone, 200) } }));
      } box.append(who);
      if (mp.host) box.append(el('label', '', 'Race for everyone who is riding'), b('km', `Distance: ${km} km`, () => { km = { 3: 5, 5: 10, 10: 20, 20: 3 }[km]; draw() }), b('race', mp.race && !mp.race.over ? 'Restart race' : 'Start race', () => mp.startRace(km))); else box.append(el('p', '', 'The host starts the races.'));
      box.append(el('p', '', 'While riding: G or cross up is the horn, 1 to 4 or cross down greets the others. Stay close behind a friend for slipstream.'), b('leave', mp.host ? 'End the ride for everyone' : 'Leave', leave));
    }
    box.append(el('br'), b('back', 'Back', () => show(false))); pageE.replaceChildren(box); if (focus) pageE.querySelector(`[data-f="${focus}"]`)?.focus();
  }
  // opened while riding, closing rides on; opened from a menu, closing returns to that menu
  const show = v => { if (v == mp.page || !pageE) return; if (!v && !mp.on) keepName(); mp.page = v; pageE.classList.toggle('on', v); if (v) { back = riding(); if (back) NB.pause(); shape = ''; draw(); pageE.querySelector(mp.on ? 'button' : '[data-f=host]')?.focus() } else { document.activeElement?.blur?.(); if (back) NB.resume(); back = false } };
  const closeAll = () => { back = false; show(false); NB.close?.() };
  mp.open = () => show(true);
  // the controller on this page: cross moves, A presses, B and Menu close
  mp.pagePad = n => { if (n == 1 || n == 9) return show(false); const l = [...pageE.querySelectorAll('button,input')], i = l.indexOf(document.activeElement); if (n == 0) document.activeElement?.click?.(); else if (n == 12 || n == 14) l[(i - 1 + l.length) % l.length]?.focus(); else if (n == 13 || n == 15) l[(i + 1) % l.length]?.focus() };
  if (typeof document === 'undefined') return;
  for (const type of ['keydown', 'keyup', 'keypress']) addEventListener(type, e => {
    if (mp.page) { e.stopImmediatePropagation(); if (type != 'keydown') return; if (e.code == 'Escape') { e.preventDefault(); show(false) } else if (e.code == 'Enter' && e.target?.id == 'mpcode') join(e.target.value); return } // typing itself still works
    if (type != 'keydown' || e.repeat || !mp.on || e.ctrlKey || e.altKey || e.metaKey || NB.busy() || !riding() || Object.values(NB.G.keys || {}).includes(e.code)) return; if (e.code == 'KeyG') mp.key('horn'); else if (/^Digit[1-4]$/.test(e.code)) mp.key(+e.code[5] - 1);
  }, true);
  function build() {
    const st = el('style'); st.textContent = css; document.head.append(st); layer = el('div'); layer.id = 'mplay'; bigE = layer.appendChild(el('div', 'big')); boardE = layer.appendChild(el('div', 'board')); toastE = layer.appendChild(el('div', 'note')); toastE.setAttribute('role', 'status');
    pageE = el('div'); pageE.id = 'mp'; pageE.setAttribute('role', 'dialog'); pageE.setAttribute('aria-label', 'Multiplayer'); document.body.append(layer, pageE); setInterval(every, 50); addEventListener('beforeunload', leave);
    api?.onMp(m => { if (m.k == 'offer') takeOffer(m.cid, m.sdp); else if (m.k == 'answer' && trying?.pc.signalingState == 'have-local-offer') trying.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }).catch(() => {}) });
  }
  document.readyState == 'loading' ? addEventListener('DOMContentLoaded', build) : build();
})();
