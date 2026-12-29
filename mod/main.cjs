// Better Nachtbahn, desktop side: the real SoundCloud site inside the game window, then the game's own main file.
// Runs from resources/app, next to the game's own package, which the installer renamed to game.asar. The game's files are changed only in memory, while they are served.
// The site gets no preload and no bridge. The mod only reads what is playing.
const { app, BrowserWindow, clipboard, WebContentsView, dialog, ipcMain, net, protocol, session } = require('electron'), hosts = require('./hosts.cjs'), fs = require('fs'), path = require('path');
let isAd = null; // the ad blocker, loaded with the first opening of the menu
const HOME = 'https://soundcloud.com/discover';
let view = null, win = null, sent = '', cover = { from: '', data: '' }, timer = null;
const isGame = e => e.senderFrame && e.senderFrame === e.sender.mainFrame && e.senderFrame.url.startsWith('app://game/index.html');
const send = (ch, x) => { if (win && !win.isDestroyed()) win.webContents.send(ch, x) };
const READ = `(()=>{const s=navigator.mediaSession,m=s&&s.metadata,q=x=>document.querySelector(x),b=q('.playControls__play');
 const img=q('.playbackSoundBadge .image span,.playbackSoundBadge [style*="background-image"]'),bg=img&&/url\\("?([^")]+)/.exec(img.style.backgroundImage);
 const title=m&&m.title||q('.playbackSoundBadge__titleLink')?.getAttribute('title')||'';
 return{title,artist:m&&m.artist||q('.playbackSoundBadge__lightLink')?.getAttribute('title')||'',cover:m&&m.artwork&&m.artwork.length?m.artwork[m.artwork.length-1].src:bg?bg[1]:'',paused:b?!b.classList.contains('playing'):s?.playbackState!='playing'}})()`;
// The site sets the volume of its player itself. Between the two sits a factor the game chooses; the site goes on seeing its own value.
let vol = 1;
const LOUD = k => `(()=>{const P=HTMLMediaElement.prototype;if(!window.__nbv){const d=Object.getOwnPropertyDescriptor(P,'volume'),own=new WeakMap,all=new Set,play=P.play,
 n=window.__nbv={k:1,all,put(e){if(!own.has(e))own.set(e,d.get.call(e));all.add(e);d.set.call(e,own.get(e)*n.k)}};
 Object.defineProperty(P,'volume',{...d,get(){return own.has(this)?own.get(this):d.get.call(this)},set(v){d.set.call(this,v);own.set(this,d.get.call(this));n.put(this)}});
 P.play=function(){n.put(this);return play.apply(this,arguments)}}
 if(__nbv.k!==${k}){__nbv.k=${k};for(const e of __nbv.all)__nbv.put(e)}})()`;
const loud = () => { if (view && !view.webContents.isDestroyed()) view.webContents.executeJavaScript(LOUD(vol)).catch(() => {}) };
ipcMain.on('nb:vol', (e, k) => { if (isGame(e) && k >= 0 && k <= 1) { vol = k; loud() } });
function guard(c) {
  c.setWindowOpenHandler(({ url }) => hosts.popup(url) ? { action: 'allow', overrideBrowserWindowOptions: { width: 520, height: 720, autoHideMenuBar: true, fullscreen: false, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } } } : { action: 'deny' });
  c.on('will-navigate', e => { if (!hosts.page(e.url)) e.preventDefault() }); c.on('will-redirect', e => { if (e.isMainFrame && !hosts.page(e.url)) e.preventDefault() });
  c.on('did-create-window', w => guard(w.webContents));
}
function open() {
  const ses = session.fromPartition('persist:soundcloud'); // on disk, so the login stays
  ses.setPermissionRequestHandler((_, __, cb) => cb(false)); ses.setPermissionCheckHandler(() => false); if (!ses.listenerCount('will-download')) ses.on('will-download', e => e.preventDefault());
  if (!isAd) { isAd = require('./engine.cjs').load(fs.readFileSync(path.join(__dirname, 'rules.bin'))); ses.webRequest.onBeforeRequest((d, cb) => cb({ cancel: isAd(d) })) }
  const v = view = new WebContentsView({ webPreferences: { session: ses, sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } }), c = v.webContents;
  guard(c); win.contentView.addChildView(v);
  c.on('before-input-event', (e, i) => { if (i.type == 'keyDown' && i.key == 'F8') { e.preventDefault(); send('nb:close') } });
  c.on('did-fail-load', (_, code, __, ___, main) => { if (main && code != -3) send('nb:state', { error: 'SoundCloud cannot be reached. Are you online?' }) });
  c.on('did-navigate', loud); c.on('dom-ready', loud);
  c.on('did-finish-load', () => send('nb:state', { ready: true }));
  c.on('render-process-gone', () => { drop(); send('nb:state', { error: 'SoundCloud crashed. Close this page and open it again.', title: '' }) });
  c.loadURL(HOME).catch(() => {}); clearInterval(timer); timer = setInterval(read, 1000);
}
function drop() { clearInterval(timer); const v = view; view = null; sent = ''; if (!v) return; if (win && !win.isDestroyed()) win.contentView.removeChildView(v); if (!v.webContents.isDestroyed()) v.webContents.close() }
async function read() {
  if (!view || view.webContents.isDestroyed()) return; let x; try { x = await view.webContents.executeJavaScript(READ) } catch { return } if (!view || !x) return;
  const from = hosts.cover(String(x.cover || '').replace(/-(?:t\d+x\d+|large|crop|small|badge)(\.\w+)$/, '-t500x500$1')) || '';
  if (from != cover.from) { cover = { from, data: '' }; if (from) fetchCover(from) }
  const out = { title: String(x.title || '').slice(0, 200), artist: String(x.artist || '').slice(0, 200), paused: !!x.paused, cover: cover.data }, key = JSON.stringify([out.title, out.artist, out.paused, from, !!cover.data]);
  if (key != sent) { sent = key; send('nb:state', out) }
}
async function fetchCover(from) {
  try { const r = await net.fetch(from, { credentials: 'omit', signal: AbortSignal.timeout(10000) }), type = (r.headers.get('content-type') || '').split(';')[0]; if (!r.ok || !/^image\/(jpeg|png|webp)$/.test(type)) return;
    const b = Buffer.from(await r.arrayBuffer()); if (b.length < 3e6 && cover.from == from) cover.data = `data:${type};base64,${b.toString('base64')}` } catch {}
}
// a rectangle shows the site there, null hides it; the music plays on
ipcMain.on('nb:place', (e, r) => {
  if (!isGame(e)) return; const w = BrowserWindow.fromWebContents(e.sender); if (w !== win) { drop(); win = w; w.on('closed', () => { clearInterval(timer); view = win = null }) }
  if (!r) { view?.setVisible(false); win.webContents.focus(); return }
  if (![r.x, r.y, r.width, r.height].every(isFinite)) return; const shown = view?.getVisible(); if (!view) open(); else if (!shown) view.setVisible(true); if (!shown) view.webContents.focus();
  view.setBounds({ x: Math.round(r.x), y: Math.round(r.y), width: Math.max(1, Math.round(r.width)), height: Math.max(1, Math.round(r.height)) });
});
ipcMain.on('nb:nav', (e, n) => { if (!isGame(e) || !view) return; const c = view.webContents, h = c.navigationHistory; if (n == 'back' && h.canGoBack()) h.goBack(); else if (n == 'home') c.loadURL(HOME).catch(() => {});
  else if (n == 'next' || n == 'prev' || n == 'play') { c.executeJavaScript(`document.querySelector('.playControls__${n}')?.click()`, true).catch(() => {}); setTimeout(read, 400) } });

require('./signal.cjs').install(ipcMain, isGame, (ch, x) => { for (const w of BrowserWindow.getAllWindows()) if (w.webContents.getURL().startsWith('app://game/index.html')) w.webContents.send(ch, x) }, t => clipboard.writeText(t));

// ---- start the game with the mod's changes ----
const GAME = path.join(process.resourcesPath, 'game.asar'), served = new Map();
function change() {
  const { PATCHES, BOOT, INDEX, patch } = require('./patches.cjs'), dist = path.join(GAME, 'dist'), names = fs.readdirSync(path.join(dist, 'assets'));
  const one = re => { const f = names.filter(n => re.test(n)); if (f.length != 1) throw new Error('unknown game files'); return 'assets/' + f[0] };
  const out = [[one(/^main-.*\.js$/), PATCHES], [one(/^boot-.*\.js$/), BOOT], ['index.html', INDEX]].map(([f, list]) => ['/' + f, patch(fs.readFileSync(path.join(dist, f), 'utf8'), list)]);
  for (const [f, text] of out) served.set(f, text); served.set('/', served.get('/index.html')); for (const f of ['nb.js', 'sky.js', 'mp.js']) served.set('/' + f, fs.readFileSync(path.join(__dirname, f), 'utf8')); served.set('/nb.js', served.get('/nb.js') + `;NB.version=${JSON.stringify(require('./package.json').version)};`);
}
const info = JSON.parse(fs.readFileSync(path.join(GAME, 'package.json'), 'utf8')); app.setVersion(info.version); app.setAppPath(GAME);
try {
  change(); const handle = protocol.handle.bind(protocol);
  protocol.handle = (scheme, answer) => handle(scheme, scheme != 'app' ? answer : async q => {
    const u = new URL(q.url), text = u.host == 'game' && served.get(u.pathname); if (!text) return answer(q);
    const base = await answer(new Request('app://game/index.html')), headers = new Headers(base.headers); headers.set('content-type', /\.js$/.test(u.pathname) ? 'text/javascript' : 'text/html'); return new Response(text, { headers });
  });
  app.whenReady().then(() => session.defaultSession.registerPreloadScript({ type: 'frame', filePath: path.join(__dirname, 'bridge.cjs') }));
} catch (e) {
  served.clear(); app.whenReady().then(() => dialog.showMessageBox({ type: 'info', title: 'Better Nachtbahn', message: 'The mod does not fit this version of NACHTBAHN.', detail: `The game starts without it. Look for a newer version of the mod.\n\n${e.message}` }));
}
require(path.join(GAME, info.main));
