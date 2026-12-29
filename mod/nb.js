// Better Nachtbahn, page side: speed effects, the SoundCloud page, the phone screen. Loaded before the game's own bundle.
(() => {
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  // 0 up to the start speed, 1 from the full speed on (100 and 300 km/h unless changed), v in m/s
  const line = v => { const a = NB.S.from ?? 100, b = Math.max(a + 10, NB.S.full ?? 300); return clamp((v * 3.6 - a) / (b - a), 0, 1) };
  const ramp = v => { const t = line(v); return t * t * (3 - 2 * t) };
  // strength of one effect: speed, times Speed feel, times its own slider
  const part = (v, name) => ramp(v) * NB.S.power * (NB.S[name] ?? 1);
  const wave = (t, f, p) => Math.sin(t * f + p) * .6 + Math.sin(t * f * 1.73 + p * 2.1) * .4;

  const NB = window.NB = {
    S: { power: 1 }, v: {}, skyTick() {}, ramp, // the game bundle points S at its own settings
    // the mod's part of the game's Credits page, above the game's own
    credits: () => `<div id="nbcred"><p class="t">Better Nachtbahn</p><p>Version ${NB.version || ''}, an unofficial mod by Johotherealsudo. Free on github.com/Johotherealsudo/better-nachtbahn, the mod's own code under the MIT licence.</p>
      <h3>The game</h3><p>NACHTBAHN is made by MotatoDev and belongs to MotatoDev: motatodev.itch.io/nachtbahn. Without it there would be nothing to make better. MotatoDev has nothing to do with this mod.</p>
      <h3>New in the mod</h3><p>Speed feel, dusk and night skies, SoundCloud on the phone, multiplayer for four and the computer riders.</p>
      <h3>Parts by others</h3><p>Ad blocker: @ghostery/adblocker, Mozilla Public License 2.0 (github.com/ghostery/adblocker). Its lists: EasyList, EasyPrivacy and EasyList Germany by The EasyList authors (easylist.to), Creative Commons Attribution-ShareAlike 3.0.</p>
      <p>Music comes from SoundCloud, which belongs to SoundCloud and has nothing to do with this mod. The songs belong to their artists.</p></div><h3 class="nbgame">The game's own credits</h3>`,
    // extra degrees of view
    fovAt: v => Math.min(30, 12 * part(v, 'view')),
    fovNow: 0, fovT: 0,
    // the same, eased over time so a crash or a restart does not snap
    fov(v) {
      NB.skyTick(); const now = performance.now(), dt = Math.min(.1, (now - NB.fovT) / 1000); NB.fovT = now;
      return NB.fovNow += (NB.fovAt(v) - NB.fovNow) * (1 - Math.exp(-dt * 4));
    },
    blur: v => 1 + .7 * part(v, 'blur'),
    blurCap: v => 2 + 1.4 * part(v, 'blur'),
    // share of the exposure the road beside the bike gets; the game itself uses .13
    edge: { value: .13 },
    edgeAt: v => Math.min(1, .13 + .32 * part(v, 'edge')),
    // factor on the loudness of the rushing air; the square root makes it audible soon after the start speed
    wind: v => 1 + 1.5 * Math.sqrt(line(v)) * NB.S.power * (NB.S.wind ?? 1),
    // radians; axis 0 pitch, 1 yaw, 2 roll
    shake: (t, v, axis) => [.0011, .0007, .0016][axis] * wave(t, [71, 53, 47][axis], axis * 2.3) * part(v, 'shake'),
    pause() {}, resume() {}, riding: () => false, open() {}, old: null, // these and the next line are set by the game bundle
    G: {}, save() {}, files: {}, hush() {}, title() {}, vol: () => 1, skyShow() {},
    rev: 0, on: false, shown: false, dirty: true, night: false,
  };

  // ---- songs on the controller: three buttons the player chooses in Settings, Controls ----
  const BUTTON = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'Left trigger', 7: 'Right trigger', 8: 'View', 9: 'Menu', 10: 'Left stick press', 11: 'Right stick press', 12: 'Cross up', 13: 'Cross down', 14: 'Cross left', 15: 'Cross right' };
  const FREE = [3, 4, 5, 10, 11, 12, 13, 14, 15], SONG = { nbNext: ['Next song', 'next'], nbPrev: ['Previous song', 'prev'], nbPlay: ['Pause or play music', 'play'] };
  // what a button does for the music; the cross skips as well as long as it has no other song job
  NB.songOf = n => { const k = Object.keys(SONG).find(k => NB.G[k] === n); return k ? SONG[k][1] : n == 15 ? 'next' : n == 14 ? 'prev' : null };
  NB.pad = n => { const s = NB.songOf(n); if (!s) return n == 12 || n == 13 ? !!NB.mp?.key(n == 12 ? 'horn' : 0) : false; NB.song(s) || NB.files[s]?.(); return true };
  // gives button n to job k; the job that had it gets the old one. Returns what to tell the player
  NB.setPad = (k, n) => {
    if (!FREE.includes(n)) return `${BUTTON[n] || 'This button'} has a fixed job and cannot be chosen.`;
    const other = Object.keys(SONG).find(x => x != k && NB.G[x] === n); if (other) NB.G[other] = NB.G[k]; NB.G[k] = n; NB.save();
    return other ? `${BUTTON[n]} was used for “${SONG[other][0]}”. The two are swapped now.` : '';
  };
  let wait = null, open = false;
  NB.padRows = panel => Object.entries(SONG).map(([k, [n]]) => ({ k, t: 'act', n, v: () => BUTTON[NB.G[k]] || 'Not set', f: () => listen(k, panel),
    d: () => 'Press Enter, then the new button on the controller. Works while riding, for SoundCloud and your own files.' + ([4, 5].includes(NB.G[k]) ? ' With the manual gearbox RB and LB change gear, and the cross skips songs.' : '') }));
  function listen(k, panel) {
    done(); const there = [...navigator.getGamepads?.() || []].some(p => p && p.buttons.length > 9); // one that sleeps shows up with its first press
    const el = panel.rows[k].el; el.classList.add('wait'); el.querySelector('output').textContent = 'Press a button'; panel.say(there ? 'Press the new button on the controller, or Esc to keep the old one.' : 'No controller found yet. Connect it and press the new button, or Esc to keep the old one.');
    wait = { k, panel, el, t: setTimeout(done, 8000) }; panel.off = () => done(); // the game's own mark for a row that waits, so its help text stays away
  }
  function done(say) { if (!wait) return; const w = wait; wait = null; clearTimeout(w.t); w.el.classList.remove('wait'); w.panel.off = null; w.panel.sync(); if (say) w.panel.say(say) }
  NB.busy = () => open || !!wait || !!NB.mp?.page;
  // sees every press on the controller before the game does; true when it was meant for the mod
  NB.padIn = n => { if (wait) { done(NB.setPad(wait.k, n)); return true } if (open) { if (n == 1 || n == 9) show(false); return true } if (NB.mp?.page) { NB.mp.pagePad(n); return true } return false };
  NB.song = () => false;
  let show = () => {};
  if (typeof document === 'undefined') return;

  // ---- phone screen: a canvas the game draws over its map while a song is loaded ----
  const W = 1024, H = 462, cv = NB.canvas = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); let cover = null, now = null;
  const FONT = '"Segoe UI","Helvetica Neue",Arial,sans-serif';
  // breaks text into at most n lines of width w, the last one shortened with …
  function lines(text, w, n) {
    const out = []; let rest = text.trim();
    while (rest && out.length < n) {
      if (g.measureText(rest).width <= w) { out.push(rest); break }
      const last = out.length == n - 1; let cut = rest.length; while (cut > 1 && g.measureText(rest.slice(0, cut) + (last ? '…' : '')).width > w) cut--;
      if (!last) { const gap = rest.lastIndexOf(' ', cut); if (gap > 0) cut = gap }
      out.push(rest.slice(0, cut).trim() + (last ? '…' : '')); rest = rest.slice(cut).trim();
    }
    return out;
  }
  function paint() {
    NB.on = !!now; const strip = NB.mp?.strip || []; NB.shown = NB.on || strip.length > 0; NB.rev++; NB.dirty = true; g.clearRect(0, 0, W, H); if (now) song(strip.length); if (strip.length) friends(strip);
  }
  // redraws only when the line of the other riders has changed
  let last = '[]'; NB.repaint = () => { const k = JSON.stringify(NB.mp.strip); if (k != last) { last = k; paint() } };
  // the other riders along the lower edge, over the map or the song
  function friends(l) {
    const w = W / l.length; g.fillStyle = '#0b0e12f2'; g.fillRect(0, H - 132, W, 132); g.textBaseline = 'alphabetic';
    l.forEach((r, i) => { const x = i * w + 26; g.fillStyle = r.colour; g.fillRect(x, H - 114, 12, 96); g.font = `700 54px ${FONT}`; g.fillStyle = '#fff'; g.fillText(lines(r.name, w - 70, 1)[0] || '', x + 30, H - 76); g.font = `500 48px ${FONT}`; g.fillStyle = '#d5dde4'; g.fillText(r.gap, x + 30, H - 22) });
  }
  function song(small) {
    g.filter = 'none'; g.fillStyle = '#16181d'; g.fillRect(0, 0, W, H);
    if (cover) { g.filter = 'blur(40px) brightness(.42) saturate(1.3)'; g.drawImage(cover, -80, -361, W + 160, W + 160); g.filter = 'none' }
    g.save(); if (small) { g.translate(W * .13, -24); g.scale(.74, .74) }
    const c = 366, cx = 62, cy = (H - c) / 2; g.save(); g.beginPath(); g.roundRect(cx, cy, c, c, 20); g.clip();
    if (cover) g.drawImage(cover, cx, cy, c, c); else { g.fillStyle = '#ff5500'; g.fillRect(cx, cy, c, c) } g.restore();
    const x = cx + c + 44, w = W - x - 40; g.textBaseline = 'alphabetic'; g.font = `700 76px ${FONT}`; const T = lines(now.title, w, 2); let y = T.length == 2 ? 142 : 184;
    g.fillStyle = '#fff'; for (const t of T) { g.fillText(t, x, y); y += 84 }
    g.font = `500 56px ${FONT}`; g.fillStyle = '#e2e6ea'; for (const t of lines(now.artist, w, 1)) g.fillText(t, x, y + 6);
    g.fillStyle = '#ff5500'; const py = 344; if (now.paused) { g.fillRect(x, py, 20, 66); g.fillRect(x + 34, py, 20, 66) } else { g.beginPath(); g.moveTo(x, py); g.lineTo(x + 58, py + 33); g.lineTo(x, py + 66); g.fill() }
    g.font = `600 40px ${FONT}`; g.fillText('SoundCloud', x + 84, py + 47); g.restore();
  }

  // the strength chosen in the first version's own menu moves into the game's settings once
  try { const o = JSON.parse(localStorage.getItem('nachtbahn.mod')); if (o && isFinite(o.power)) NB.old = clamp(+o.power, 0, 1.5); localStorage.removeItem('nachtbahn.mod') } catch {}

  // ---- SoundCloud page: the space where the desktop side puts the real site ----
  const api = window.nbmod, css = `
  #nb{position:fixed;inset:0;z-index:99999;display:none;flex-direction:column;background:#121212;font:17px Bahnschrift,"DIN Alternate","Segoe UI",sans-serif;color:#dfe6ec}
  #nb.on{display:flex}#nb .bar{display:flex;gap:8px;background:#05070a;padding:6px 3vw}#nb .gap{flex:1}
  #nb button{background:none;border:0;color:#dfe6ec;padding:8px 14px;font:inherit;cursor:pointer}#nb button:hover,#nb button:focus-visible{background:#e0452f;color:#fff;outline:0}
  #nb .site{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;color:#a9b6c1}`;
  let el, rode = false; const $ = s => el.querySelector(s);
  function build() {
    const st = document.createElement('style'); st.textContent = css + '#nbcred .t{font-size:30px;font-weight:600;line-height:1.2;color:#fff;margin:0 0 6px}#menu .cred .nbgame{font-size:22px;margin:30px 0 8px;padding-top:22px;border-top:1px solid #ffffff2e}'; document.head.append(st);
    el = document.createElement('div'); el.id = 'nb'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'SoundCloud');
    el.innerHTML = `<div class="bar"><button id="nbback">‹ Back</button><button id="nbhome">Home</button><span class="gap"></span><button id="nbx">Return to game (F8 or B)</button></div><div class="site" role="status">Loading SoundCloud…</div>`;
    document.body.append(el);
    $('#nbback').onclick = () => api?.nav('back'); $('#nbhome').onclick = () => api?.nav('home'); $('#nbx').onclick = () => show(false);
    new ResizeObserver(place).observe($('.site'));
  }
  const place = () => { if (open) { const r = $('.site').getBoundingClientRect(); api?.place({ x: r.x, y: r.y, width: r.width, height: r.height }) } };
  // opened while riding, closing rides on; opened from a menu, closing returns to that menu
  show = v => {
    if (v == open || !el) return; open = v; el.classList.toggle('on', v);
    if (v) { rode = NB.riding(); if (rode) NB.pause(); place() } else { api?.place(null); if (rode) NB.resume(); rode = false }
  };
  NB.open = () => show(true); NB.close = () => { rode = false; show(false) };
  // next, prev or play; true when SoundCloud has a song, otherwise the player's own files are meant
  NB.song = s => { if (!NB.on) return false; api?.nav(s); return true };
  // SoundCloud follows Master volume, Mute and its own slider
  let vol = -1; setInterval(() => { const k = NB.vol(); if (k !== vol) api?.vol(vol = k) }, 100);
  addEventListener('pointerdown', () => done(), true); addEventListener('blur', () => done());
  // registered before the game's own listeners: while the page is open no key reaches the game
  for (const type of ['keydown', 'keyup', 'keypress']) addEventListener(type, e => {
    if (e.code == 'F8') { e.preventDefault(); e.stopImmediatePropagation(); if (type == 'keydown' && !e.repeat) show(!open); return }
    if (wait) { e.preventDefault(); e.stopImmediatePropagation(); if (type == 'keydown' && !e.repeat) done(); return }
    if (!open) return; e.stopImmediatePropagation(); if (type == 'keydown' && e.code == 'Escape') { e.preventDefault(); show(false) }
  }, true);
  let art = '';
  api?.onClose(() => show(false));
  api?.onState(NB.heard = x => {
    if (x.error) { $('.site').textContent = x.error; if (x.title === undefined) return } else if (x.ready) { $('.site').textContent = ''; return }
    const was = now; now = x.title ? { title: String(x.title), artist: String(x.artist || ''), paused: !!x.paused } : null;
    const a = now && x.cover || ''; if (a != art) { art = a; cover = null; if (a) { const i = new Image(); i.onload = () => { if (art == a) { cover = i; paint() } }; i.src = a } }
    if (now && !now.paused) { if (!was || was.paused) NB.hush(); if (was?.title != now.title) NB.title(now) }
    paint();
  });
  document.readyState == 'loading' ? addEventListener('DOMContentLoaded', build) : build();
})();
