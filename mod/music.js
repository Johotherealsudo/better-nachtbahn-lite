// Better Nachtbahn, the music page: search, lists, player and the look of the phone. SoundCloud's own website works unseen behind it.
(() => {
  const NB = window.NB, api = window.nbmod; if (typeof document === 'undefined') return;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }, btn = (cls, text, f) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = f; return b };
  const ICON = { play: 'M7 4l13 8-13 8z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z', next: 'M5 4l10 8-10 8zM16 4h3v16h-3z', prev: 'M19 4L9 12l10 8zM5 4h3v16H5z', like: 'M12 20C5 14.5 2.5 11.5 2.5 8.300A4.700 4.700 0 0 1 12 6.200a4.700 4.700 0 0 1 9.500 2.100C21.500 11.500 19 14.500 12 20z', shuffle: 'M16 3l5 4-5 4V8.500h-1.600l-7.200 9H3v-3h2.800l7.200-9h3zM3 5.500h4.200l2 2.500-1.900 2.400-1.500-1.900H3zM16 13l5 4-5 4v-3.500h-3l-1.900-2.400 1.900-2.400 1.400 1.800H16z', repeat: 'M17 2l5 4-5 4V7.500H7V12H4V4.500h13zM7 22l-5-4 5-4v2.500h10V12h3v7.500H7z' };
  const icon = n => { const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'), p = document.createElementNS(N, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[n]); s.append(p); return s };
  const face = (b, n, label) => { if (b.dataset.i != n) { b.dataset.i = n; b.replaceChildren(icon(n)) } b.title = label; b.setAttribute('aria-label', label) };
  // name, address, needs a login
  const LOOK = 'look', TABS = [['Discover', '/discover'], ['Feed', '/feed', 1], ['Likes', '/you/likes', 1], ['Playlists', '/you/sets', 1], ['History', '/you/history', 1]], FIND = [['Songs', 'sounds'], ['Playlists', 'sets'], ['Albums', 'albums'], ['Artists', 'people']];

  const css = `#nb{position:fixed;inset:0;z-index:99999;display:none;grid-template:minmax(0,1fr) auto/230px minmax(0,1fr);background:#090c10;font:17px Bahnschrift,"DIN Alternate","Segoe UI",sans-serif;color:#dfe6ec;user-select:none}#nb.on{display:grid}
  #nb *{box-sizing:border-box}#nb button{background:none;border:0;color:inherit;font:inherit;text-align:left;cursor:pointer;padding:0}#nb [hidden]{display:none!important}#nb :focus{outline:0}#nb :focus-visible{outline:3px solid #ef4b35;outline-offset:2px}
  #nb nav{display:flex;flex-direction:column;padding:28px 0 16px;background:#05070a;overflow:auto;scrollbar-width:none}#nb nav b{font-size:30px;font-weight:600;color:#fff;padding:0 26px 18px}#nb nav button{padding:11px 26px;font-size:19px;border-left:4px solid transparent;outline-offset:-3px}#nb nav button:hover{background:#ffffff12}#nb nav button[aria-current=true]{border-color:#e0452f;background:#ffffff14;color:#fff}#nb nav i{flex:1;min-height:18px}#nb nav .low{font-size:16px;color:#a9b6c1;padding:9px 26px}
  #nb main{display:flex;flex-direction:column;min-width:0;min-height:0}#nb .find{display:flex;gap:10px;padding:26px 34px 14px}#nb input[type=search]{flex:1;min-width:0;max-width:620px;background:#171d24;border:1px solid #3a4753;border-radius:6px;color:#fff;font:inherit;font-size:19px;padding:11px 16px;user-select:text}#nb input[type=search]:focus{outline:2px solid #ef4b35;outline-offset:0}#nb input::placeholder{color:#8d9aa6}
  #nb .solid{background:#c93a26;color:#fff;padding:11px 22px;border-radius:6px}#nb .solid:hover{background:#e0452f}#nb .plain{padding:11px 18px;border-radius:6px;background:#1b222a}#nb .plain:hover{background:#2a343f}
  #nb .kinds{display:flex;gap:8px;padding:0 34px 10px}#nb .kinds button{padding:7px 16px;border-radius:20px;background:#171d24;font-size:16px}#nb .kinds button:hover{background:#2a343f}#nb .kinds button[aria-pressed=true]{background:#dfe6ec;color:#090c10}
  #nb .list{flex:1;min-height:0;overflow-y:auto;padding:6px 34px 34px;scrollbar-width:thin;scrollbar-color:#ffffff40 transparent}#nb h2{font-size:28px;font-weight:600;color:#fff;margin:10px 0 14px}#nb h3{font-size:20px;font-weight:600;color:#fff;margin:28px 0 12px}#nb .note{color:#a9b6c1;margin:26px 0;line-height:1.5;max-width:620px}#nb .note button{margin:16px 12px 0 0;display:inline-block}
  #nb .top{display:flex;gap:24px;align-items:center;margin:4px 0 20px}#nb .top img,#nb .top .none{width:148px;height:148px;border-radius:8px;object-fit:cover;background:#1b222a;flex:none}#nb .top.artist img{border-radius:50%}#nb .top h2{margin:0 0 4px;font-size:32px}#nb .top p{margin:0 0 14px;color:#a9b6c1}#nb .top p button:hover{color:#fff;text-decoration:underline}
  #nb .row{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;border-radius:8px;gap:12px;padding-right:16px}#nb .row:hover{background:#ffffff0e}#nb .hit{display:grid;grid-template-columns:56px minmax(0,1fr);gap:16px;align-items:center;padding:8px 10px;border-radius:8px;outline-offset:-3px}#nb .hit>span{min-width:0}#nb .row img,#nb .row .none{width:56px;height:56px;border-radius:5px;object-fit:cover;background:#1b222a;display:block}#nb .row.artist img{border-radius:50%}
  #nb .t,#nb .a{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#nb .t{font-size:18px;color:#fff}#nb .a{color:#a9b6c1;font-size:16px;margin-top:2px}#nb .side{color:#8d9aa6;font-size:15px;white-space:nowrap}#nb .side button{padding:6px 10px;margin-left:8px;border-radius:5px;color:#a9b6c1}#nb .side button:hover{background:#ffffff1c;color:#fff}#nb .row.now{background:#e0452f2b}#nb .row.now .t{color:#ff8a75}
  #nb .tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:20px 18px}#nb .tile{min-width:0;border-radius:8px}#nb .tile img,#nb .tile .none{width:100%;aspect-ratio:1;border-radius:8px;object-fit:cover;background:#1b222a;display:block;margin-bottom:9px}#nb .tile:hover img{filter:brightness(1.18)}#nb .tile .t{font-size:16px}#nb .tile .a{font-size:15px}
  #nb footer{grid-column:1/3;display:grid;grid-template-columns:minmax(0,1fr) minmax(320px,1.5fr) minmax(0,1fr);align-items:center;gap:26px;background:#11161c;border-top:1px solid #232c35;padding:12px 26px}#nb .song{display:grid;grid-template-columns:58px minmax(0,1fr) 40px;gap:14px;align-items:center}#nb .song img,#nb .song .none{width:58px;height:58px;border-radius:5px;object-fit:cover;background:#1b222a;display:block}
  #nb .keys{display:flex;justify-content:center;gap:10px;align-items:center}#nb .ico{position:relative;width:40px;height:40px;display:grid;place-items:center;border-radius:50%;color:#c5cfd8}#nb .ico:hover{background:#ffffff1c;color:#fff}#nb .ico svg{width:21px;height:21px;fill:currentColor}#nb .ico.on{color:#ff6a50}#nb .ico.big{width:50px;height:50px;background:#fff;color:#0b0e12}#nb .ico.big:hover{background:#ffd9d2;color:#0b0e12}#nb .ico:disabled{opacity:.35;pointer-events:none}#nb .ico.one::after{content:"1";position:absolute;font-size:13px;right:3px;bottom:1px}
  #nb .line{display:grid;grid-template-columns:56px 1fr 56px;gap:10px;align-items:center;color:#a9b6c1;font-size:14px;margin-top:6px;min-height:20px}#nb .line output:first-child{text-align:right}#nb input[type=range]{width:100%;height:20px;margin:0;accent-color:#ef4b35;cursor:pointer}#nb input[type=range]:disabled{opacity:.25}#nb .end{text-align:right}#nb .end .plain{display:inline-block}
  #nb .looks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;max-width:860px}#nb .looks button{border-radius:10px;padding:8px 8px 9px;background:#151b21;border:2px solid transparent;text-align:center}#nb .looks button:hover{background:#202932}#nb .looks button[aria-pressed=true]{border-color:#ef4b35;color:#fff}#nb canvas{position:static;display:block;width:100%;height:auto;aspect-ratio:1024/462;border-radius:6px;background:linear-gradient(100deg,#c9dcc4 0 46%,#6d8fe0 46% 50%,#e4e8e2 50%)}#nb .looks canvas{margin-bottom:8px}#nb .glass{width:min(540px,100%);background:#020304;border:3px solid #2c353e;border-radius:26px;padding:12px 16px}#nb .glass canvas{border-radius:12px}
  #nb .pick{display:flex;flex-wrap:wrap;gap:10px}#nb .pick button{padding:9px 16px;border-radius:6px;background:#151b21;border:2px solid transparent;display:flex;gap:10px;align-items:center}#nb .pick button:hover{background:#202932}#nb .pick button[aria-pressed=true]{border-color:#ef4b35;color:#fff}#nb .pick s{width:20px;height:20px;border-radius:50%;display:block}
  #nb .web,#nb .site{display:none}#nb.web{grid-template:auto minmax(0,1fr)/1fr}#nb.web>nav,#nb.web>main,#nb.web>footer{display:none}#nb.web>.web{display:flex;gap:14px;align-items:center;padding:10px 26px;background:#05070a}#nb .web span{flex:1;color:#a9b6c1}#nb.web>.site{display:grid;place-items:center;color:#a9b6c1;min-height:0}`;

  let root, nav, listE, kindsE, findE, siteE, foot, open = false, rode = false, web = false, login = false, started = false, user = null, failed = '';
  // at: the page shown; trail: the ones Back returns to; data: the list as SoundCloud last gave it, known: its mark
  let at = { path: '/discover', kind: 'sounds', words: '' }, trail = [], data = null, known = '', asked = 0, moreAt = 0, looks = [], drag = false;
  const mine = p => TABS.some(t => t[2] && t[1] == p), closed = () => user === false && mine(at.path), finding = () => at.path.startsWith('/search/');

  // ---- opening and closing: opened while riding, closing rides on; opened from a menu, closing returns there ----
  const show = v => {
    if (v == open || !root) return; open = v; root.classList.toggle('on', v);
    if (!v) { site(false); api?.sc({ do: 'rest' }); document.activeElement?.blur?.(); if (rode) NB.resume(); rode = false; return }
    rode = NB.riding(); if (rode) NB.pause(); if (!started) { started = true; asked = performance.now() } api?.sc({ do: 'start' }); draw(); player(); (at.path == LOOK ? nav.querySelector('[aria-current=true]') : findE.input).focus({ preventScroll: true }); tick();
  };
  NB.musicShow = show; NB.musicOpen = () => open; NB.open = () => show(true); NB.close = () => { rode = false; show(false) };
  // SoundCloud's own website, for signing in and for everything this page does not have
  const place = () => { if (web && open) { const r = siteE.getBoundingClientRect(); api?.place({ x: r.x, y: r.y, width: r.width, height: r.height }) } };
  function site(on) { if (on == web) return; web = on; root.classList.toggle('web', on); if (on) return place(); login = false; api?.place(null); if (open) { load(); root.focus() } }
  const signIn = () => { login = true; site(true); setTimeout(() => login && api?.sc({ do: 'login' }), 400) }, signed = f => user === false ? signIn() : f();

  // ---- going through SoundCloud ----
  function load() { data = null; known = ''; moreAt = 0; asked = performance.now(); if (at.path != LOOK && !closed()) api?.sc({ do: 'go', path: at.path }); draw() }
  function go(next, keep = true) { if (keep) { trail.push(at); if (trail.length > 40) trail.shift() } at = { ...at, words: '', ...next }; findE.input.value = at.words; load(); listE.scrollTop = 0 }
  const search = (words, kind) => go({ path: `/search/${kind}?q=${encodeURIComponent(words).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16))}`, kind, words }, !finding());
  const back = () => { const t = trail.pop(); if (t) go(t, false); return !!t }, press = n => api?.sc({ do: 'press', n });
  const again = () => { failed = ''; asked = performance.now(); api?.sc({ do: 'again' }); draw() };

  function cover(u, size) { if (!u) return el('span', 'none'); const i = el('img'); i.loading = 'lazy'; i.alt = ''; i.src = '/nbcover?u=' + encodeURIComponent(u.replace(/-(t\d+x\d+|large|small|badge)(?=\.\w+$)/, '-' + size)); return i }
  function draw() {
    const path = at.path; for (const b of nav.querySelectorAll('[data-p]')) b.setAttribute('aria-current', b.dataset.p == path); kindsE.hidden = !finding(); for (const b of kindsE.children) b.setAttribute('aria-pressed', b.dataset.k == at.kind);
    findE.form.hidden = path == LOOK; findE.back.hidden = !trail.length; nav.querySelector('.in').hidden = user !== false; if (path == LOOK) return phone(); looks = [];
    const say = (text, ...l) => { const n = el('div', 'note', text); if (l.length) n.append(el('br'), ...l); listE.replaceChildren(n) }, original = () => btn('plain', 'Open the SoundCloud website', () => site(true));
    if (failed) return say(failed, btn('solid', 'Try again', again));
    if (closed()) return say('Sign in to SoundCloud to see this. You sign in on SoundCloud’s own page, the mod never sees your password.', btn('solid', 'Sign in', signIn));
    if (!data || data.loading) { const slow = performance.now() - asked > 15000; return say(slow ? 'SoundCloud is slow to answer.' : 'Loading…', ...slow ? [original()] : []) }
    if (!data.items.length && !data.top) return say(finding() ? `Nothing found for “${at.words}”.` : 'Nothing here yet.', original());
    const had = listE.contains(document.activeElement) && document.activeElement.dataset.f, y = listE.scrollTop, out = [];
    if (data.top) {
      const x = data.top, T = el('div', 'top' + (x.artist ? ' artist' : '')), r = el('div'), p = el('p'); p.append(x.by ? btn('', x.sub, () => go({ path: x.by })) : x.sub || ''); if (x.info) p.append(` · ${x.info} songs`); r.append(el('h2', '', x.title), p);
      if (x.play) r.append(btn('solid', 'Play all', () => signed(() => api?.sc({ do: 'playTop' })))); T.append(cover(x.cover, 't300x300'), r); out.push(T);
    } else out.push(el('h2', '', finding() ? `Results for “${at.words}”` : TABS.find(t => t[1] == path)?.[0] || 'Music'));
    let group = '', box = null; for (const x of data.items) {
      if (x.group && x.group != group) { group = x.group; out.push(el('h3', '', group)); box = null }
      const want = x.kind == 'list' ? 'tiles' : 'rows', now = !!NB.now?.href && NB.now.href == x.href, b = btn(x.kind == 'list' ? 'tile' : 'hit', null, () => x.kind != 'track' ? go({ path: x.href }) : signed(() => NB.now?.href == x.href ? press('play') : api?.sc({ do: 'play', id: x.id }))); if (box?.className != want) out.push(box = el('div', want)); b.dataset.f = x.href;
      if (x.kind == 'list') { b.append(cover(x.cover, 't200x200'), el('span', 't', x.title), el('span', 'a', x.artist)); box.append(b); continue }
      const r = el('div', 'row' + (x.kind == 'artist' ? ' artist' : '') + (now ? ' now' : '')), s = el('span'), side = el('span', 'side', x.info); r.dataset.h = x.href; s.append(el('span', 't', x.title)); if (x.artist) s.append(el('span', 'a', x.artist)); b.append(cover(x.cover, 't120x120'), s); if (x.by && x.by != path) side.append(btn('', 'Artist', () => go({ path: x.by }))); r.append(b, side); box.append(r);
    }
    listE.replaceChildren(...out); listE.scrollTop = y; if (had) [...listE.querySelectorAll('[data-f]')].find(e => e.dataset.f == had)?.focus({ preventScroll: true });
  }
  // asks for the list while the page is open; only a changed one comes back
  let asking = false; async function tick() {
    if (!open || web || asking || !api || at.path == LOOK || closed() || failed) return; const want = at; asking = true;
    try { const r = await api.sc({ do: 'list', have: known }); if (r && want === at) { if (r.key != known) { known = r.key; data = r.list; draw() } else if (!data?.items.length && performance.now() - asked > 15000 && !listE.querySelector('button')) draw() } } catch {} asking = false;
    if (data?.items.length && data.items.length < 300 && listE.scrollTop + listE.clientHeight > listE.scrollHeight - 900 && performance.now() - moreAt > 1500) { moreAt = performance.now(); api.sc({ do: 'more' }) }
  }

  // ---- the look of the phone ----
  function phone() {
    const l = NB.look(), had = document.activeElement?.dataset?.f, y = listE.scrollTop, set = (k, v) => { NB.G[k] = v; NB.save(); NB.paint(); phone() }, canvas = w => { const c = el('canvas'); c.width = w; c.height = w * 462 / 1024; return c }, big = canvas(1024), glass = el('div', 'glass'), grid = el('div', 'looks'), out = [el('h2', '', 'Phone display'), glass, el('h3', '', 'Layout'), grid]; glass.append(big); looks = [[big, null]];
    const add = (box, f, on, ...inner) => { const b = btn('', null, f); b.dataset.f = box.dataset.k + inner.at(-1); b.setAttribute('aria-pressed', on); b.append(...inner); box.append(b) }; grid.dataset.k = 'l';
    for (const [k, n] of Object.entries(NB.LAYOUT)) { const c = canvas(512); looks.push([c, k]); add(grid, () => set('nbPhLay', k), k == l.layout, c, n) }
    const pick = title => { const p = el('div', 'pick'); p.dataset.k = title; out.push(el('h3', '', title), p); return p }, colours = pick('Colour'), backs = pick('Background'), times = pick('Song position');
    for (const [k, n] of Object.entries(NB.COLOUR)) { const s = el('s'); s.style.background = k == 'auto' ? 'conic-gradient(#ff5500,#ffc23d,#3ddc84,#4aa3ff,#a974ff,#ff5500)' : n; add(colours, () => set('nbPhCol', k), k == l.colour, s, k == 'auto' ? n : k[0].toUpperCase() + k.slice(1)) }
    for (const [k, n] of Object.entries(NB.BACK)) add(backs, () => set('nbPhBack', k), k == l.back, n); for (const [k, n] of [[true, 'Show'], [false, 'Hide']]) add(times, () => set('nbPhTime', k), k == l.time, n);
    listE.replaceChildren(...out); listE.scrollTop = y; preview(); if (had) [...listE.querySelectorAll('[data-f]')].find(e => e.dataset.f == had)?.focus({ preventScroll: true });
  }
  function preview() { const l = NB.look(); for (const [c, k] of looks) { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.scale(c.width / 1024, c.width / 1024); NB.drawSong(g, NB.demo(), k ? { ...l, layout: k } : l, 462, NB.turn) } }

  // ---- the player along the bottom ----
  function player() {
    const s = NB.now, f = foot, art = s && NB.art || ''; f.t.textContent = s ? s.title : 'No song yet'; f.a.textContent = s ? s.artist : 'Pick one, it plays on while you ride'; if (f.src !== art) { f.src = art; f.img.hidden = !art; f.none.hidden = !!art; if (art) f.img.src = art }
    face(f.play, s && !s.paused ? 'pause' : 'play', s && !s.paused ? 'Pause' : 'Play'); f.like.hidden = !s; f.like.classList.toggle('on', !!s?.liked); face(f.like, 'like', s?.liked ? 'Remove the like' : 'Like'); f.shuffle.classList.toggle('on', !!s?.shuffle); face(f.shuffle, 'shuffle', s?.shuffle ? 'Shuffle: on' : 'Shuffle: off'); f.repeat.classList.toggle('on', !!s?.repeat); f.repeat.classList.toggle('one', s?.repeat == 'one'); face(f.repeat, 'repeat', 'Repeat: ' + (s?.repeat == 'one' ? 'this song' : s?.repeat || 'off'));
    for (const b of [f.play, f.next, f.prev, f.shuffle, f.repeat]) b.disabled = !s; f.at.disabled = !s?.dur; if (!drag) f.at.value = s?.dur ? s.pos / s.dur : 0; f.from.textContent = s?.dur ? NB.time(drag ? f.at.value * s.dur : s.pos) : ''; f.to.textContent = s?.dur ? NB.time(s.dur) : '';
    for (const r of listE.querySelectorAll('.row[data-h]')) r.classList.toggle('now', !!s?.href && r.dataset.h == s.href); if (looks.length && open) preview();
  }
  const seek = k => { api?.sc({ do: 'seek', k }); if (NB.now) { NB.now.pos = k * NB.now.dur; player() } };
  // news from the website: an error, a fresh start, who is signed in, the song
  NB.musicHeard = x => {
    if (!root) return; if (x.error) { failed = x.error; siteE.textContent = x.error; if (open) draw(); return } if (x.ready) { siteE.textContent = ''; const f = failed; failed = ''; if (f || at.path != '/discover' && !web) load(); return }
    if (typeof x.user == 'boolean' && x.user !== user) { const out = user === false; user = x.user; if (user && login) { login = false; if (web) site(false) } else if (user && out && mine(at.path)) load(); else if (open) draw() } if (open) player();
  };

  // ---- keys and controller: arrows and cross go to the nearest button in that direction ----
  const all = () => [...root.querySelectorAll('button,input')].filter(e => !e.disabled && e.offsetParent);
  function move(dx, dy) {
    const a = document.activeElement, from = a !== root && root.contains(a) && a.offsetParent ? a.getBoundingClientRect() : null; if (!from) return all()[0]?.focus();
    if (dx && a === foot.at) return seek(Math.min(1, Math.max(0, (NB.now.pos + dx * 10) / NB.now.dur)));
    let best = null, low = Infinity; for (const e of all()) {
      if (e === a) continue; const r = e.getBoundingClientRect(), ahead = dx > 0 ? r.left - from.right : dx < 0 ? from.left - r.right : dy > 0 ? r.top - from.bottom : from.top - r.bottom; if (ahead < -6) continue;
      const beside = dx ? Math.max(0, r.top - from.bottom, from.top - r.bottom) : Math.max(0, r.left - from.right, from.left - r.right), aside = dx ? Math.abs(r.top + r.bottom - from.top - from.bottom) / 2 : Math.abs(r.left - from.left), d = Math.max(0, ahead) + (beside ? 200 + beside * 3 : 0) + aside * .2; if (d < low) { low = d; best = e }
    }
    if (best) { best.focus({ preventScroll: true }); if (listE.contains(best)) best.scrollIntoView({ block: 'nearest' }); if (dy < 0 && best === listE.querySelector('button')) listE.scrollTop = 0 }
  }
  const step = d => { const l = [...nav.querySelectorAll('[data-p]')], n = l[(Math.max(0, l.findIndex(b => b.dataset.p == at.path)) + d + l.length) % l.length]; n.focus(); n.click() };
  let held = 0, stick = '';
  NB.musicPad = n => {
    if (web) { if (n == 1 || n == 9) site(false); return } if (n >= 12 && n <= 15) { held = performance.now() + 380; return move(n == 14 ? -1 : n == 15 ? 1 : 0, n == 12 ? -1 : n == 13 ? 1 : 0) }
    if (n == 0) { if (root.contains(document.activeElement)) document.activeElement.click() } else if (n == 1) back() || show(false); else if (n == 9) show(false); else if (n == 4 || n == 5) step(n == 4 ? -1 : 1); else if (NB.now && (n == 3 || n == 6 || n == 7)) press(n == 3 ? 'play' : n == 6 ? 'prev' : 'next');
  };
  // the stick, and a cross that is held
  function pads() {
    if (!open || web) return; const p = [...navigator.getGamepads?.() || []].find(p => p && p.buttons.length > 9); if (!p) return; const x = p.axes[0] || 0, y = p.axes[1] || 0, cross = [12, 13, 14, 15].find(i => p.buttons[i]?.pressed), s = Math.max(Math.abs(x), Math.abs(y)) > .6 ? Math.abs(x) > Math.abs(y) ? x > 0 ? 15 : 14 : y > 0 ? 13 : 12 : 0, n = cross || s, t = performance.now();
    if (!n) { stick = ''; return } const fresh = !cross && stick !== s; stick = cross ? '' : s; if (!fresh && t < held) return; held = t + (fresh ? 380 : 110); move(n == 14 ? -1 : n == 15 ? 1 : 0, n == 12 ? -1 : n == 13 ? 1 : 0);
  }
  NB.musicKey = e => {
    if (e.code == 'Escape') { e.preventDefault(); if (!e.repeat) web ? site(false) : show(false); return } if (web) return; const a = document.activeElement, typing = a === findE.input, d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code];
    if (d && !(typing && d[0])) { e.preventDefault(); move(...d) } else if (e.code == 'Tab') { e.preventDefault(); const l = all(); l[(l.indexOf(a) + (e.shiftKey ? -1 : 1) + l.length) % l.length]?.focus() }
  };

  function build() {
    const st = el('style'); st.textContent = css; document.head.append(st); root = el('div'); root.id = 'nb'; root.tabIndex = -1; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Music');
    nav = el('nav'); nav.append(el('b', '', 'Music')); for (const [n, path] of [...TABS, ['Phone display', LOOK]]) { const b = btn('', n, () => { trail = []; go({ path }, false) }); b.dataset.p = path; nav.append(b) }
    const inn = btn('low in', 'Sign in', signIn); inn.hidden = true; nav.append(el('i'), inn, btn('low', 'SoundCloud website', () => site(true)), btn('low', 'Return to game (F8)', () => show(false)));
    const main = el('main'), input = el('input'); findE = { form: el('form', 'find'), input, back: btn('plain', '‹ Back', back) }; Object.assign(input, { type: 'search', placeholder: 'Search SoundCloud', autocomplete: 'off', spellcheck: false, maxLength: 80 }); input.setAttribute('aria-label', 'Search SoundCloud'); const s = btn('solid', 'Search', null); s.type = 'submit'; findE.form.append(findE.back, input, s); findE.form.onsubmit = e => { e.preventDefault(); const w = input.value.trim(); if (w) search(w, at.kind) };
    kindsE = el('div', 'kinds'); for (const [n, k] of FIND) { const b = btn('', n, () => search(at.words, k)); b.dataset.k = k; kindsE.append(b) } listE = el('div', 'list'); main.append(findE.form, kindsE, listE);
    const ico = (n, label, f, big) => { const b = btn('ico' + (big ? ' big' : ''), null, f); face(b, n, label); return b }, f = foot = { img: el('img'), none: el('span', 'none'), t: el('span', 't'), a: el('span', 'a'), at: el('input'), from: el('output'), to: el('output') }; for (const [n, l] of [['like', 'Like'], ['shuffle', 'Shuffle'], ['prev', 'Previous song'], ['play', 'Play'], ['next', 'Next song'], ['repeat', 'Repeat']]) f[n] = ico(n, l, () => press(n), n == 'play');
    const box = (cls, ...l) => { const e = el('div', cls); e.append(...l); return e }, bar = el('footer'); f.img.alt = ''; f.img.hidden = true; f.src = ''; Object.assign(f.at, { type: 'range', min: 0, max: 1, step: .001, value: 0 }); f.at.setAttribute('aria-label', 'Song position'); f.at.oninput = () => { drag = true; player() }; f.at.onchange = () => { drag = false; seek(+f.at.value) };
    const texts = box('', f.t, f.a); texts.style.minWidth = 0; bar.append(box('song', box('', f.img, f.none), texts, f.like), box('', box('keys', f.shuffle, f.prev, f.play, f.next, f.repeat), box('line', f.from, f.at, f.to)), box('end', btn('plain', 'Phone display', () => nav.querySelector(`[data-p="${LOOK}"]`).click())));
    siteE = el('div', 'site', 'Loading SoundCloud…'); root.append(nav, main, bar, box('web', btn('plain', '‹ Back to music', () => site(false)), el('span', '', 'SoundCloud’s own website'), btn('plain', 'Return to game (F8)', () => show(false))), siteE); document.body.append(root); new ResizeObserver(place).observe(siteE);
    setInterval(tick, 400); setInterval(pads, 40); setInterval(() => { if (open && looks.length && NB.now && !NB.now.paused) { NB.turn += .14; preview() } }, 100);
  }
  document.readyState == 'loading' ? addEventListener('DOMContentLoaded', build) : build();
})();
