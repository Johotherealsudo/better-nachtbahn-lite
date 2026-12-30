// Multiplayer, desktop side: how two PCs find each other. The ride itself goes from PC to PC (WebRTC, in mp.js).
// A public WebTorrent tracker passes one hello each way. The hello is encrypted with a key made from the invite code, which the tracker never gets.
const { createCipheriv, createDecipheriv, createHash, randomBytes, randomInt, scryptSync } = require('crypto');
const TRACKERS = (process.env.NB_TRACKERS || 'wss://tracker.openwebtorrent.com,wss://tracker.webtorrent.dev').split(','),
  LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
// what a player typed, as a code, or null
const readCode = x => {
  const c = String(x).toUpperCase().replace(/[\s-]/g, '');
  return c.length == 8 && [...c].every(l => LETTERS.includes(l)) ? c : null;
};
const keyOf = code => scryptSync(code, 'nachtbahn-mod multiplayer 1', 32);
const topicOf = key => createHash('sha1').update('topic').update(key).digest('latin1');
function seal(key, x) {
  const iv = randomBytes(12),
    c = createCipheriv('aes-256-gcm', key, iv),
    b = Buffer.concat([c.update(JSON.stringify(x), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), b]).toString('base64');
}
function unseal(key, text) {
  try {
    const b = Buffer.from(String(text).slice(0, 40000), 'base64'),
      d = createDecipheriv('aes-256-gcm', key, b.subarray(0, 12), { authTagLength: 16 });
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
  } catch {
    return null;
  }
}

// one meeting place, open while hosting or while joining. tell(kind, data): 'offer' {cid, sdp}, 'answer' {sdp}
function meet(code, tell) {
  const key = keyOf(code),
    topic = topicOf(key),
    me = '-NB0001-' + randomBytes(6).toString('hex'),
    socks = new Map(),
    back = new Map(),
    timers = new Set();
  let offer = null,
    over = false;
  const later = (f, ms) => {
    const t = setTimeout(() => {
      timers.delete(t);
      if (!over) f();
    }, ms);
    timers.add(t);
  };
  const put = (ws, x) => {
    if (ws.readyState == 1) ws.send(JSON.stringify({ action: 'announce', info_hash: topic, peer_id: me, ...x }));
  };
  // a guest sends its hello to everyone at this meeting place; only the host answers
  const hello = ws =>
    put(ws, {
      numwant: offer ? 6 : 0,
      uploaded: 0,
      downloaded: 0,
      left: 1,
      offers: offer
        ? Array.from({ length: 6 }, () => ({
            offer_id: randomBytes(10).toString('hex'),
            offer: { type: 'offer', sdp: seal(key, offer) },
          }))
        : [],
    });
  function dial(url, wait = 2000) {
    let ws;
    try {
      ws = new WebSocket(url);
    } catch {
      return;
    }
    socks.set(url, ws);
    ws.onopen = () => {
      wait = 2000;
      hello(ws);
    };
    ws.onmessage = e => {
      let m;
      try {
        m = JSON.parse(String(e.data));
      } catch {
        return;
      }
      if (!m || m.info_hash != topic) return;
      if (m.offer && !offer) {
        const x = unseal(key, m.offer.sdp);
        if (!x || typeof x.cid != 'string' || typeof x.sdp != 'string') return;
        back.set(x.cid, { ws, to: m.peer_id, id: m.offer_id });
        if (back.size > 40) back.delete(back.keys().next().value);
        tell('offer', { cid: x.cid, sdp: x.sdp });
      } else if (m.answer && offer) {
        const x = unseal(key, m.answer.sdp);
        if (x && x.cid === offer.cid && typeof x.sdp == 'string') tell('answer', { sdp: x.sdp });
      }
    };
    ws.onerror = () => {};
    ws.onclose = () => {
      if (!over) later(() => dial(url, Math.min(60000, wait * 2)), wait);
    };
  }
  const again = () => {
    for (const ws of socks.values()) hello(ws);
    later(again, offer ? 6000 : 45000);
  };
  return {
    // a host waits for hellos, a guest gives its own
    start(x = null) {
      offer = x;
      for (const u of TRACKERS) dial(u);
      later(again, offer ? 6000 : 45000);
    },
    answer(cid, sdp) {
      const b = back.get(cid);
      if (b) put(b.ws, { to_peer_id: b.to, offer_id: b.id, answer: { type: 'answer', sdp: seal(key, { cid, sdp }) } });
    },
    close() {
      over = true;
      for (const t of timers) clearTimeout(t);
      for (const ws of socks.values())
        try {
          ws.close();
        } catch {}
    },
  };
}
// connects it to the game's page; ok(e) says whether a message really comes from there
function install(ipcMain, ok, send, copy) {
  let at = null,
    mine = '';
  const stop = () => {
      at?.close();
      at = null;
      mine = '';
    },
    str = (x, n) => typeof x == 'string' && x.length <= n,
    open = code => {
      stop();
      return (at = meet(code, (k, d) => send('nb:mp', { k, ...d })));
    };
  ipcMain.handle('nb:mp', (e, m) => {
    if (!ok(e) || !m) return null;
    if (m.op == 'host') {
      const code = newCode();
      open(code).start();
      return (mine = code);
    }
    if (m.op == 'join') {
      const code = readCode(m.code);
      if (!code || !str(m.cid, 40) || !str(m.sdp, 20000)) return null;
      open(code).start({ cid: m.cid, sdp: m.sdp });
      return code;
    }
    if (m.op == 'answer' && str(m.cid, 40) && str(m.sdp, 20000)) at?.answer(m.cid, m.sdp);
    if (m.op == 'copy' && mine) {
      copy(mine.slice(0, 4) + '-' + mine.slice(4));
      return true;
    }
    if (m.op == 'stop') stop();
    return null;
  });
}
module.exports = { install, meet, newCode, readCode, keyOf, topicOf, seal, unseal };
