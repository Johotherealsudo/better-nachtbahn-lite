// Better Nachtbahn, desktop side: SoundCloud's website behind the mod's own music page, then the game's own main file.
// Runs from resources/app, next to the game's own package, which the installer renamed to game.asar. The game's files are changed only in memory, while they are served.
// The site gets no preload and no bridge. The mod reads its lists and presses its buttons, see site.cjs. It is seen only for signing in or when the player asks for it.
const { app, BrowserWindow, clipboard, shell, WebContentsView, dialog, ipcMain, net, protocol, session } = require('electron'),
  hosts = require('./hosts.cjs'),
  site = require('./site.cjs'),
  { createHash } = require('crypto'),
  fs = require('fs'),
  path = require('path');
let isAd = null; // the ad blocker, loaded with the first opening of the menu
const BASE = 'https://soundcloud.com',
  HOME = BASE + '/discover',
  SIZE = { width: 1280, height: 1500 }; // unseen it is tall, so it loads long lists
let view = null,
  win = null,
  sent = '',
  cover = { from: '', data: '' },
  timer = null;
const isGame = e =>
  e.senderFrame && e.senderFrame === e.sender.mainFrame && e.senderFrame.url.startsWith('app://game/index.html');
const send = (ch, x) => {
  if (win && !win.isDestroyed()) win.webContents.send(ch, x);
};
// The site sets the volume of its player itself. Between the two sits a factor the game chooses; the site goes on seeing its own value.
// Unseen and awake it lies beside the window, but for one dark pixel in the corner: a hidden page would neither load pictures nor longer lists. While riding it rests, only the music goes on.
let seen = false,
  who = null;
const unseen = awake => {
  if (!view) return;
  seen = false;
  const w = win.getContentBounds();
  view.setBounds({ x: w.width - 1, y: w.height - 1, ...SIZE });
  view.setVisible(awake);
};
let vol = 1;
const LOUD =
  k => `(()=>{const P=HTMLMediaElement.prototype;if(!window.__nbv){const d=Object.getOwnPropertyDescriptor(P,'volume'),own=new WeakMap,all=new Set,play=P.play,
 n=window.__nbv={k:1,all,put(e){if(!own.has(e))own.set(e,d.get.call(e));all.add(e);d.set.call(e,own.get(e)*n.k)}};
 Object.defineProperty(P,'volume',{...d,get(){return own.has(this)?own.get(this):d.get.call(this)},set(v){d.set.call(this,v);own.set(this,d.get.call(this));n.put(this)}});
 P.play=function(){n.put(this);return play.apply(this,arguments)}}
 if(__nbv.k!==${k}){__nbv.k=${k};for(const e of __nbv.all)__nbv.put(e)}})()`;
const loud = () => {
  if (view && !view.webContents.isDestroyed()) view.webContents.executeJavaScript(LOUD(vol)).catch(() => {});
};
ipcMain.on('nb:vol', (e, k) => {
  if (isGame(e) && k >= 0 && k <= 1) {
    vol = k;
    loud();
  }
});
function guard(c) {
  c.setWindowOpenHandler(({ url }) =>
    hosts.popup(url)
      ? {
          action: 'allow',
          overrideBrowserWindowOptions: {
            width: 520,
            height: 720,
            autoHideMenuBar: true,
            fullscreen: false,
            webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
          },
        }
      : { action: 'deny' },
  );
  c.on('will-navigate', e => {
    if (!hosts.page(e.url)) e.preventDefault();
  });
  c.on('will-redirect', e => {
    if (e.isMainFrame && !hosts.page(e.url)) e.preventDefault();
  });
  c.on('did-create-window', w => guard(w.webContents));
}
function open() {
  const ses = session.fromPartition('persist:soundcloud'); // on disk, so the login stays
  ses.setPermissionRequestHandler((_, __, cb) => cb(false));
  ses.setPermissionCheckHandler(() => false);
  if (!ses.listenerCount('will-download')) ses.on('will-download', e => e.preventDefault());
  if (!isAd) {
    isAd = require('./ads.cjs').load(fs.readFileSync(path.join(__dirname, 'ads.txt'), 'utf8'));
    ses.webRequest.onBeforeRequest((d, cb) => cb({ cancel: isAd(d) }));
  }
  const v = (view = new WebContentsView({
      webPreferences: {
        session: ses,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        backgroundThrottling: false,
      },
    })),
    c = v.webContents;
  guard(c);
  win.contentView.addChildView(v);
  unseen(true);
  c.on('before-input-event', (e, i) => {
    if (i.type == 'keyDown' && i.key == 'F8') {
      e.preventDefault();
      send('nb:close');
    }
  });
  c.on('did-fail-load', (_, code, __, ___, main) => {
    if (main && code != -3) send('nb:state', { error: 'SoundCloud cannot be reached. Are you online?' });
  });
  c.on('did-navigate', loud);
  c.on('dom-ready', loud);
  c.on('did-finish-load', () => send('nb:state', { ready: true }));
  c.on('render-process-gone', () => {
    drop();
    send('nb:state', { error: 'SoundCloud crashed. Close this page and open it again.', title: '' });
  });
  c.loadURL(HOME).catch(() => {});
  clearInterval(timer);
  timer = setInterval(read, 1000);
}
function drop() {
  clearInterval(timer);
  const v = view;
  view = null;
  sent = '';
  if (!v) return;
  if (win && !win.isDestroyed()) win.contentView.removeChildView(v);
  if (!v.webContents.isDestroyed()) v.webContents.close();
}
async function read() {
  if (!view || view.webContents.isDestroyed()) return;
  let x;
  try {
    x = await view.webContents.executeJavaScript(site.PLAYER);
  } catch {
    return;
  }
  if (!view || !x) return;
  const was = who;
  who = x.user;
  if (was !== who) x.user = null; // believed when two looks in a row say the same
  const from = hosts.cover(String(x.cover || '').replace(/-(?:t\d+x\d+|large|crop|small|badge)(\.\w+)$/, '-t500x500$1')) || '';
  if (from != cover.from) {
    cover = { from, data: '' };
    if (from) fetchCover(from);
  }
  const out = {
      title: String(x.title || '').slice(0, 200),
      artist: String(x.artist || '').slice(0, 200),
      paused: !!x.paused,
      cover: cover.data,
      href: site.path(x.href) || '',
      pos: +x.pos || 0,
      dur: +x.dur || 0,
      liked: !!x.liked,
      shuffle: !!x.shuffle,
      repeat: String(x.repeat || ''),
      user: typeof x.user == 'boolean' && x.user === who ? who : null,
    },
    key = JSON.stringify({ ...out, cover: [from, !!cover.data] });
  if (key != sent) {
    sent = key;
    send('nb:state', out);
  }
}
// one picture from SoundCloud's picture servers, asked without any login
async function picture(from) {
  const r = await net.fetch(from, { credentials: 'omit', signal: AbortSignal.timeout(10000) }),
    type = (r.headers.get('content-type') || '').split(';')[0];
  if (!r.ok || !/^image\/(jpeg|png|webp)$/.test(type)) return null;
  const b = Buffer.from(await r.arrayBuffer());
  return b.length < 3e6 ? { b, type } : null;
}
async function fetchCover(from) {
  try {
    const r = await picture(from);
    if (!r) return;
    const { b, type } = r;
    if (cover.from == from) cover.data = `data:${type};base64,${b.toString('base64')}`;
  } catch {}
}
const mine = e => {
  const w = BrowserWindow.fromWebContents(e.sender);
  if (w !== win) {
    drop();
    win = w;
    w.on('resize', () => {
      if (view && !seen) unseen(view.getVisible());
    });
    w.on('closed', () => {
      clearInterval(timer);
      view = win = null;
    });
  }
};
// a rectangle shows the site there, null hides it; the music plays on
ipcMain.on('nb:place', (e, r) => {
  if (!isGame(e)) return;
  mine(e);
  if (!r) {
    if (seen) {
      unseen(true);
      win.webContents.focus();
    }
    return;
  }
  if (![r.x, r.y, r.width, r.height].every(isFinite)) return;
  if (!view) open();
  if (!seen) {
    seen = true;
    view.setVisible(true);
    view.webContents.focus();
  }
  view.setBounds({
    x: Math.round(r.x),
    y: Math.round(r.y),
    width: Math.max(1, Math.round(r.width)),
    height: Math.max(1, Math.round(r.height)),
  });
});
const run = async code => {
  if (!code || !view || view.webContents.isDestroyed()) return null;
  try {
    return await view.webContents.executeJavaScript(code, true);
  } catch {
    return null;
  }
};
const press = n => {
  run(site.press(n));
  setTimeout(read, 250);
  setTimeout(read, 900);
};
ipcMain.on('nb:nav', (e, n) => {
  if (isGame(e)) press(n);
}); // the song buttons while riding
// what the music page asks for; addresses are checked, everything else is a number or a word from a fixed list
ipcMain.handle('nb:sc', async (e, m) => {
  if (!isGame(e) || !m) return null;
  mine(e);
  if (m.do == 'start') {
    if (!view) open();
    else {
      if (!seen) unseen(true);
      sent = '';
      read();
    }
    return true;
  }
  if (m.do == 'rest') {
    if (!seen) unseen(false);
    return true;
  }
  if (m.do == 'again') {
    if (!view) open();
    else view.webContents.loadURL(HOME).catch(() => {});
    return true;
  }
  if (!view) return null;
  if (m.do == 'list') {
    const list = await run(m.view == 'queue' ? site.QUEUE : site.LIST);
    if (!list || !Array.isArray(list.items)) return null;
    const s = JSON.stringify(list),
      key = createHash('sha1').update(s).digest('hex');
    return s.length > 2e6 ? null : key === m.have ? { key } : { key, list };
  }
  if (m.do == 'copy') {
    const p = site.path(m.path);
    if (p) clipboard.writeText(BASE + p);
    return !!p;
  }
  if (m.do == 'act') {
    const r = await run(site.act(m.id, String(m.what)));
    setTimeout(read, 400);
    return r;
  }
  if (m.do == 'go') {
    const p = site.path(m.path);
    if (!p) return false;
    const now = view.webContents.getURL();
    if (now == BASE + p) return true;
    if (!now.startsWith(BASE + '/') || !(await run(site.go(p)))) view?.webContents.loadURL(BASE + p).catch(() => {});
    return true;
  }
  if (m.do == 'press') return press(String(m.n));
  if (m.do == 'seek') {
    const r = await run(site.seek(m.k));
    setTimeout(read, 250);
    return r;
  }
  const code = {
    more: site.more,
    play: site.play(m.id),
    playTop: site.playTop,
    login: site.login,
    said: site.said(m.id),
    queue: site.queue(m.id, String(m.what)),
    queueOff: site.queueOff,
  };
  return Object.hasOwn(code, m.do) ? run(code[m.do]) : null;
});

// ---- Spotify: its own app plays, Windows says what; spotify.cjs keeps the helper that asks ----
const spotify = require('./spotify.cjs')(x => send('nb:spotify', x));
app.on('will-quit', () => spotify.stop());
ipcMain.handle('nb:sp', async (e, m) => {
  if (!isGame(e) || !m) return null;
  mine(e);
  if (m.do == 'start') return spotify.start();
  if (m.do == 'stop') {
    spotify.stop();
    return true;
  }
  if (m.do == 'open') {
    const words = String(m.words || '')
      .slice(0, 80)
      .trim();
    try {
      await app.getApplicationInfoForProtocol('spotify://');
      await shell.openExternal(words ? 'spotify:search:' + encodeURIComponent(words) : 'spotify:');
      return true;
    } catch {
      return false;
    }
  }
  return spotify.tell(m.do, m.k);
});

require('./signal.cjs').install(
  ipcMain,
  isGame,
  (ch, x) => {
    for (const w of BrowserWindow.getAllWindows())
      if (w.webContents.getURL().startsWith('app://game/index.html')) w.webContents.send(ch, x);
  },
  t => clipboard.writeText(t),
);

// ---- start the game with the mod's changes ----
const GAME = path.join(process.resourcesPath, 'game.asar'),
  served = new Map();
function change() {
  const { PATCHES, BOOT, INDEX, patch } = require('./patches.cjs'),
    dist = path.join(GAME, 'dist'),
    names = fs.readdirSync(path.join(dist, 'assets'));
  const one = re => {
    const f = names.filter(n => re.test(n));
    if (f.length != 1) throw new Error('unknown game files');
    return 'assets/' + f[0];
  };
  const out = [
    [one(/^main-.*\.js$/), PATCHES],
    [one(/^boot-.*\.js$/), BOOT],
    ['index.html', INDEX],
  ].map(([f, list]) => ['/' + f, patch(fs.readFileSync(path.join(dist, f), 'utf8'), list)]);
  for (const [f, text] of out) served.set(f, text);
  served.set('/', served.get('/index.html'));
  for (const f of ['nb.js', 'ride.js', 'phone.js', 'music.js', 'sky.js', 'wear.js', 'green.js', 'mp.js'])
    served.set('/' + f, fs.readFileSync(path.join(__dirname, f), 'utf8'));
  served.set('/nb.js', served.get('/nb.js') + `;NB.version=${JSON.stringify(require('./package.json').version)};`);
}
const info = JSON.parse(fs.readFileSync(path.join(GAME, 'package.json'), 'utf8'));
app.setVersion(info.version);
app.setAppPath(GAME);
// the update button: get, look (asked by the player), quiet (once per start) and go
const up = require('./update.cjs')({
  app,
  net,
  now: require('./package.json').version,
  game: info.version,
  tell: x => {
    for (const w of BrowserWindow.getAllWindows())
      if (w.webContents.getURL().startsWith('app://game/index.html')) w.webContents.send('nb:up', x);
  },
});
try {
  change();
  const handle = protocol.handle.bind(protocol);
  protocol.handle = (scheme, answer) =>
    handle(
      scheme,
      scheme != 'app'
        ? answer
        : async q => {
            const u = new URL(q.url);
            if (u.host == 'game' && u.pathname == '/nbcover') {
              const from = hosts.cover(u.searchParams.get('u') || ''),
                p = from && (await picture(from).catch(() => null));
              return p
                ? new Response(p.b, { headers: { 'content-type': p.type, 'cache-control': 'private, max-age=86400' } })
                : new Response(null, { status: 404 });
            }
            const text = u.host == 'game' && served.get(u.pathname);
            if (!text) return answer(q);
            const base = await answer(new Request('app://game/index.html')),
              headers = new Headers(base.headers);
            headers.set('content-type', /\.js$/.test(u.pathname) ? 'text/javascript' : 'text/html');
            return new Response(text, { headers });
          },
    );
  ipcMain.handle('nb:up', (e, d) =>
    !isGame(e) ? null : d == 'look' ? up.look(true) : d == 'quiet' ? up.look(false) : d == 'go' ? up.go() : up.get(),
  );
  app
    .whenReady()
    .then(() => session.defaultSession.registerPreloadScript({ type: 'frame', filePath: path.join(__dirname, 'bridge.cjs') }));
} catch (e) {
  served.clear();
  // the game's window, as soon as it can be seen
  const host = async () => {
    for (let i = 0; i < 100; i++) {
      const w = BrowserWindow.getAllWindows().find(w => w.isVisible() && w.webContents.getURL().startsWith('app://game/index.html'));
      if (w) return w;
      await new Promise(r => setTimeout(r, 300));
    }
  };
  app.whenReady().then(() => require('./misfit.cjs')({ dialog, up, game: info.version, why: e.message, host }));
}
require(path.join(GAME, info.main));
