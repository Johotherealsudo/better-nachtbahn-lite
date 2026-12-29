// NACHTBAHN mod, page side: speed effects, the SoundCloud page, the phone screen. Loaded before the game's own bundle.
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
    pause() {}, resume() {}, riding: () => false, open() {}, old: null, // the first three are set by the game bundle
    rev: 0, on: false, dirty: true, night: false,
  };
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
    NB.on = !!now; NB.rev++; NB.dirty = true; if (!now) return;
    g.filter = 'none'; g.fillStyle = '#16181d'; g.fillRect(0, 0, W, H);
    if (cover) { g.filter = 'blur(40px) brightness(.42) saturate(1.3)'; g.drawImage(cover, -80, -361, W + 160, W + 160); g.filter = 'none' }
    const c = 366, cx = 62, cy = (H - c) / 2; g.save(); g.beginPath(); g.roundRect(cx, cy, c, c, 20); g.clip();
    if (cover) g.drawImage(cover, cx, cy, c, c); else { g.fillStyle = '#ff5500'; g.fillRect(cx, cy, c, c) } g.restore();
    const x = cx + c + 44, w = W - x - 40; g.textBaseline = 'alphabetic'; g.font = `700 76px ${FONT}`; const T = lines(now.title, w, 2); let y = T.length == 2 ? 142 : 184;
    g.fillStyle = '#fff'; for (const t of T) { g.fillText(t, x, y); y += 84 }
    g.font = `500 56px ${FONT}`; g.fillStyle = '#e2e6ea'; for (const t of lines(now.artist, w, 1)) g.fillText(t, x, y + 6);
    g.fillStyle = '#ff5500'; const py = 344; if (now.paused) { g.fillRect(x, py, 20, 66); g.fillRect(x + 34, py, 20, 66) } else { g.beginPath(); g.moveTo(x, py); g.lineTo(x + 58, py + 33); g.lineTo(x, py + 66); g.fill() }
    g.font = `600 40px ${FONT}`; g.fillText('SoundCloud', x + 84, py + 47);
  }

  // the strength chosen in the first version's own menu moves into the game's settings once
  try { const o = JSON.parse(localStorage.getItem('nachtbahn.mod')); if (o && isFinite(o.power)) NB.old = clamp(+o.power, 0, 1.5); localStorage.removeItem('nachtbahn.mod') } catch {}

  // ---- SoundCloud page: the space where the desktop side puts the real site ----
  const api = window.nbmod, css = `
  #nb{position:fixed;inset:0;z-index:99999;display:none;flex-direction:column;background:#121212;font:17px Bahnschrift,"DIN Alternate","Segoe UI",sans-serif;color:#dfe6ec}
  #nb.on{display:flex}#nb .bar{display:flex;gap:8px;background:#05070a;padding:6px 3vw}#nb .gap{flex:1}
  #nb button{background:none;border:0;color:#dfe6ec;padding:8px 14px;font:inherit;cursor:pointer}#nb button:hover,#nb button:focus-visible{background:#e0452f;color:#fff;outline:0}
  #nb .site{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;color:#a9b6c1}`;
  let el, open = false, rode = false; const $ = s => el.querySelector(s);
  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    el = document.createElement('div'); el.id = 'nb'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'SoundCloud');
    el.innerHTML = `<div class="bar"><button id="nbback">‹ Back</button><button id="nbhome">Home</button><span class="gap"></span><button id="nbx">Return to game (F8)</button></div><div class="site" role="status">Loading SoundCloud…</div>`;
    document.body.append(el);
    $('#nbback').onclick = () => api?.nav('back'); $('#nbhome').onclick = () => api?.nav('home'); $('#nbx').onclick = () => show(false);
    new ResizeObserver(place).observe($('.site'));
  }
  const place = () => { if (open) { const r = $('.site').getBoundingClientRect(); api?.place({ x: r.x, y: r.y, width: r.width, height: r.height }) } };
  // opened while riding, closing rides on; opened from a menu, closing returns to that menu
  function show(v) {
    if (v == open || !el) return; open = v; el.classList.toggle('on', v);
    if (v) { rode = NB.riding(); if (rode) NB.pause(); place() } else { api?.place(null); if (rode) NB.resume(); rode = false }
  }
  NB.open = () => show(true);
  // true when SoundCloud has a song to skip; otherwise the game skips the player's own files
  NB.skip = d => { if (!NB.on) return false; api?.nav(d > 0 ? 'next' : 'prev'); return true };
  // registered before the game's own listeners: while the page is open no key reaches the game
  for (const type of ['keydown', 'keyup', 'keypress']) addEventListener(type, e => {
    if (e.code == 'F8') { e.preventDefault(); e.stopImmediatePropagation(); if (type == 'keydown' && !e.repeat) show(!open); return }
    if (!open) return; e.stopImmediatePropagation(); if (type == 'keydown' && e.code == 'Escape') { e.preventDefault(); show(false) }
  }, true);
  let art = '';
  api?.onClose(() => show(false));
  api?.onState(x => {
    if (x.error) { $('.site').textContent = x.error; if (x.title === undefined) return } else if (x.ready) { $('.site').textContent = ''; return }
    now = x.title ? { title: String(x.title), artist: String(x.artist || ''), paused: !!x.paused } : null;
    const a = now && x.cover || ''; if (a != art) { art = a; cover = null; if (a) { const i = new Image(); i.onload = () => { if (art == a) { cover = i; paint() } }; i.src = a } }
    paint();
  });
  document.readyState == 'loading' ? addEventListener('DOMContentLoaded', build) : build();
})();
