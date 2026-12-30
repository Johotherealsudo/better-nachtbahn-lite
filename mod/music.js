// Better Nachtbahn, the music page: search, lists, player and the look of the phone. SoundCloud's own website works unseen behind it.
(() => {
  const NB = window.NB,
    api = window.nbmod;
  // which artist or song an address belongs to, and the pages beside it; null for everything else
  NB.near = (p, artist, song) => {
    const [, a, b, c, d] = p.split('/');
    if (!a || d || /^(discover|feed|you|search.*|charts|stream|tags|pages|signin)$/.test(a)) return null;
    const own = artist.some(x => x[1] == '/' + b);
    if (!b || (own && !c)) return { root: '/' + a, tabs: artist };
    return !own && (!c || song.some(x => x[1] == '/' + c)) ? { root: `/${a}/${b}`, tabs: song } : null;
  };
  if (typeof document === 'undefined') return;
  const el = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = text;
      return e;
    },
    btn = (cls, text, f) => {
      const b = el('button', cls, text);
      b.type = 'button';
      b.onclick = f;
      return b;
    };
  const ICON = {
    play: 'M7 4l13 8-13 8z',
    pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
    next: 'M5 4l10 8-10 8zM16 4h3v16h-3z',
    prev: 'M19 4L9 12l10 8zM5 4h3v16H5z',
    like: 'M12 20C5 14.5 2.5 11.5 2.5 8.300A4.700 4.700 0 0 1 12 6.200a4.700 4.700 0 0 1 9.500 2.100C21.500 11.500 19 14.500 12 20z',
    shuffle:
      'M16 3l5 4-5 4V8.500h-1.600l-7.200 9H3v-3h2.800l7.200-9h3zM3 5.500h4.200l2 2.500-1.900 2.400-1.500-1.900H3zM16 13l5 4-5 4v-3.500h-3l-1.900-2.400 1.900-2.400 1.400 1.800H16z',
    more: 'M5 10a2 2 0 1 0 .01 0zM12 10a2 2 0 1 0 .01 0zM19 10a2 2 0 1 0 .01 0z',
    queue: 'M3 5h13v2.400H3zM3 10.500h13v2.400H3zM3 16h8v2.400H3zM15 14.500l7 4-7 4z',
    sound: 'M3 9h4l6-5v16l-6-5H3zM16 8.500c2 1.500 2 5.500 0 7zM18.500 5.500c4 3 4 10 0 13l-1-1.500c3-2.500 3-7.500 0-10z',
    remove:
      'M6.500 5L12 10.500 17.500 5 19 6.500 13.500 12l5.500 5.500-1.500 1.500-5.500-5.500L6.500 19 5 17.500 10.500 12 5 6.500z',
    repeat: 'M17 2l5 4-5 4V7.500H7V12H4V4.500h13zM7 22l-5-4 5-4v2.500h10V12h3v7.500H7z',
  };
  const icon = n => {
    const N = 'http://www.w3.org/2000/svg',
      s = document.createElementNS(N, 'svg'),
      p = document.createElementNS(N, 'path');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', ICON[n]);
    s.append(p);
    return s;
  };
  const face = (b, n, label) => {
    if (b.dataset.i != n) {
      b.dataset.i = n;
      b.replaceChildren(icon(n));
    }
    b.title = label;
    b.setAttribute('aria-label', label);
  };
  // name, address, needs a login
  const LOOK = 'look',
    SPOT = 'spotify',
    QUEUE = 'queue',
    TABS = [
      ['Discover', '/discover'],
      ['Charts', '/charts/top'],
      ['Feed', '/feed', 1],
      ['Likes', '/you/likes', 1],
      ['Playlists', '/you/sets', 1],
      ['Albums', '/you/albums', 1],
      ['Stations', '/you/stations', 1],
      ['Following', '/you/following', 1],
      ['History', '/you/history', 1],
      ['Next up', QUEUE],
    ],
    FIND = [
      ['Everything', ''],
      ['Songs', 'sounds'],
      ['Playlists', 'sets'],
      ['Albums', 'albums'],
      ['Artists', 'people'],
    ];
  // the pages of an artist and of a song, and the filters of the song search
  const ARTIST = [
      ['All', ''],
      ['Popular', '/popular-tracks'],
      ['Songs', '/tracks'],
      ['Albums', '/albums'],
      ['Playlists', '/sets'],
      ['Reposts', '/reposts'],
      ['Follows', '/following'],
    ],
    SONG = [
      ['Song', ''],
      ['Related songs', '/recommended'],
      ['In albums', '/albums'],
      ['In playlists', '/sets'],
    ];
  const WHEN = [
      ['any time', ''],
      ['past day', 'last_day'],
      ['past week', 'last_week'],
      ['past month', 'last_month'],
      ['past year', 'last_year'],
    ],
    LONG = [
      ['any', ''],
      ['under 2 min', 'short'],
      ['2 to 10 min', 'medium'],
      ['10 to 30 min', 'long'],
      ['over 30 min', 'epic'],
    ];

  const css = `#nb{position:fixed;inset:0;z-index:99999;display:none;grid-template:minmax(0,1fr) auto/230px minmax(0,1fr);background:#090c10;font:17px Bahnschrift,"DIN Alternate","Segoe UI",sans-serif;color:#dfe6ec;user-select:none}
  #nb.on{display:grid}
  #nb *{box-sizing:border-box}
  #nb button{background:none;border:0;color:inherit;font:inherit;text-align:left;cursor:pointer;padding:0}
  #nb [hidden]{display:none!important}
  #nb :focus{outline:0}
  #nb :focus-visible{outline:3px solid #ef4b35;outline-offset:2px}
  #nb nav{display:flex;flex-direction:column;padding:28px 0 16px;background:#05070a;overflow:auto;scrollbar-width:none}
  #nb nav b{font-size:30px;font-weight:600;color:#fff;padding:0 26px 18px}
  #nb nav button{padding:11px 26px;font-size:19px;border-left:4px solid transparent;outline-offset:-3px}
  #nb nav button:hover{background:#ffffff12}
  #nb nav button[aria-current=true]{border-color:#e0452f;background:#ffffff14;color:#fff}
  #nb nav i{flex:1;min-height:18px}
  #nb nav .low{font-size:16px;color:#a9b6c1;padding:9px 26px}
  #nb main{display:flex;flex-direction:column;min-width:0;min-height:0}
  #nb .find{display:flex;gap:10px;padding:26px 34px 14px}
  #nb input[type=search]{flex:1;min-width:0;max-width:620px;background:#171d24;border:1px solid #3a4753;border-radius:6px;color:#fff;font:inherit;font-size:19px;padding:11px 16px;user-select:text}
  #nb input[type=search]:focus{outline:2px solid #ef4b35;outline-offset:0}
  #nb input::placeholder{color:#8d9aa6}
  #nb .solid{background:#c93a26;color:#fff;padding:11px 22px;border-radius:6px}
  #nb .solid:hover{background:#e0452f}
  #nb .plain{padding:11px 18px;border-radius:6px;background:#1b222a}
  #nb .plain:hover{background:#2a343f}
  #nb .kinds{display:flex;gap:8px;padding:0 34px 10px}
  #nb .kinds button{padding:7px 16px;border-radius:20px;background:#171d24;font-size:16px}
  #nb .kinds button:hover{background:#2a343f}
  #nb .kinds button[aria-pressed=true]{background:#dfe6ec;color:#090c10}
  #nb .list{flex:1;min-height:0;overflow-y:auto;padding:6px 34px 34px;scrollbar-width:thin;scrollbar-color:#ffffff40 transparent}
  #nb h2{font-size:28px;font-weight:600;color:#fff;margin:10px 0 14px}
  #nb h3{font-size:20px;font-weight:600;color:#fff;margin:28px 0 12px}
  #nb .note{color:#a9b6c1;margin:26px 0;line-height:1.5;max-width:620px}
  #nb .note button{margin:16px 12px 0 0;display:inline-block}
  #nb .top{display:flex;gap:24px;align-items:center;margin:4px 0 20px}
  #nb .top img,#nb .top .none{width:148px;height:148px;border-radius:8px;object-fit:cover;background:#1b222a;flex:none}
  #nb .top.artist img{border-radius:50%}
  #nb .top h2{margin:0 0 4px;font-size:32px}
  #nb .top p{margin:0 0 14px;color:#a9b6c1}
  #nb .top p button:hover{color:#fff;text-decoration:underline}
  #nb .row{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;border-radius:8px;gap:12px;padding-right:16px}
  #nb .row:hover{background:#ffffff0e}
  #nb .hit{display:grid;grid-template-columns:56px minmax(0,1fr);gap:16px;align-items:center;padding:8px 10px;border-radius:8px;outline-offset:-3px}
  #nb .hit>span{min-width:0}
  #nb .row img,#nb .row .none{width:56px;height:56px;border-radius:5px;object-fit:cover;background:#1b222a;display:block}
  #nb .row.artist img{border-radius:50%}
  #nb .t,#nb .a{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #nb .t{font-size:18px;color:#fff}
  #nb .a{color:#a9b6c1;font-size:16px;margin-top:2px}
  #nb .side{color:#8d9aa6;font-size:15px;white-space:nowrap}
  #nb .side button{padding:6px 10px;margin-left:8px;border-radius:5px;color:#a9b6c1}
  #nb .side button:hover{background:#ffffff1c;color:#fff}
  #nb .row.now{background:#e0452f2b}
  #nb .row.now .t{color:#ff8a75}
  #nb .tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:20px 18px}
  #nb .tile{min-width:0;border-radius:8px}
  #nb .tile img,#nb .tile .none{width:100%;aspect-ratio:1;border-radius:8px;object-fit:cover;background:#1b222a;display:block;margin-bottom:9px}
  #nb .tile:hover img{filter:brightness(1.18)}
  #nb .tile .t{font-size:16px}
  #nb .tile .a{font-size:15px}
  #nb footer{grid-column:1/3;display:grid;grid-template-columns:minmax(0,1fr) minmax(320px,1.5fr) minmax(0,1fr);align-items:center;gap:26px;background:#11161c;border-top:1px solid #232c35;padding:12px 26px}
  #nb .song{display:grid;grid-template-columns:58px minmax(0,1fr) 40px;gap:14px;align-items:center}
  #nb .song img,#nb .song .none{width:58px;height:58px;border-radius:5px;object-fit:cover;background:#1b222a;display:block}
  #nb .keys{display:flex;justify-content:center;gap:10px;align-items:center}
  #nb .ico{position:relative;width:40px;height:40px;display:grid;place-items:center;border-radius:50%;color:#c5cfd8}
  #nb .ico:hover{background:#ffffff1c;color:#fff}
  #nb .ico svg{width:21px;height:21px;fill:currentColor}
  #nb .ico.on{color:#ff6a50}
  #nb .ico.big{width:50px;height:50px;background:#fff;color:#0b0e12}
  #nb .ico.big:hover{background:#ffd9d2;color:#0b0e12}
  #nb .ico:disabled{opacity:.35;pointer-events:none}
  #nb .ico.one::after{content:"1";position:absolute;font-size:13px;right:3px;bottom:1px}
  #nb .line{display:grid;grid-template-columns:56px 1fr 56px;gap:10px;align-items:center;color:#a9b6c1;font-size:14px;margin-top:6px;min-height:20px}
  #nb .line output:first-child{text-align:right}
  #nb input[type=range]{width:100%;height:20px;margin:0;accent-color:#ef4b35;cursor:pointer}
  #nb input[type=range]:disabled{opacity:.25}
  #nb .end{text-align:right}
  #nb .end .plain{display:inline-block}
  #nb .looks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;max-width:860px}
  #nb .looks button{border-radius:10px;padding:8px 8px 9px;background:#151b21;border:2px solid transparent;text-align:center}
  #nb .looks button:hover{background:#202932}
  #nb .looks button[aria-pressed=true]{border-color:#ef4b35;color:#fff}
  #nb canvas{position:static;display:block;width:100%;height:auto;aspect-ratio:1024/462;border-radius:6px;background:linear-gradient(100deg,#c9dcc4 0 46%,#6d8fe0 46% 50%,#e4e8e2 50%)}
  #nb .looks canvas{margin-bottom:8px}
  #nb .glass{width:min(540px,100%);background:#020304;border:3px solid #2c353e;border-radius:26px;padding:12px 16px}
  #nb .glass canvas{border-radius:12px}
  #nb .pick{display:flex;flex-wrap:wrap;gap:10px}
  #nb .pick button{padding:9px 16px;border-radius:6px;background:#151b21;border:2px solid transparent;display:flex;gap:10px;align-items:center}
  #nb .pick button:hover{background:#202932}
  #nb .pick button[aria-pressed=true]{border-color:#ef4b35;color:#fff}
  #nb .pick s{width:20px;height:20px;border-radius:50%;display:block}
  #nb nav button{padding:8px 26px;font-size:18px}
  #nb .kinds{flex-wrap:wrap}
  #nb .row .side{display:flex;align-items:center;gap:2px}
  #nb .row .side>span{margin-right:10px}
  #nb .row .side .ico{padding:0;margin:0;border-radius:50%}
  #nb .row .side .ico.on{color:#ff6a50}
  #nb .cell{position:relative;min-width:0}
  #nb .cell .tile{display:block;width:100%}
  #nb .cell .ico{position:absolute;right:6px;top:6px;background:#05070acc;color:#fff}
  #nb .acts{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  #nb .acts .plain{padding:10px 16px}
  #nb .acts .on{color:#ff8a75}
  #nb .about{white-space:pre-line;color:#a9b6c1;line-height:1.45;max-width:820px;margin:0 0 18px;user-select:text;overflow-wrap:anywhere}
  #nb .said{display:grid;grid-template-columns:44px minmax(0,1fr);gap:14px;padding:9px 10px;max-width:860px}
  #nb .said img,#nb .said .none{width:44px;height:44px;border-radius:50%;object-fit:cover;background:#1b222a}
  #nb .said p{margin:3px 0 0;color:#dfe6ec;overflow-wrap:anywhere;line-height:1.4}
  #nb .said small{color:#8d9aa6;font-size:15px}
  #nb .said button{color:#a9b6c1}
  #nb .said button:hover{color:#fff;text-decoration:underline}
  #nb .list>.plain{margin-bottom:14px}
  #nb .menu{position:fixed;z-index:3;min-width:220px;padding:6px;border-radius:8px;background:#1b222a;border:1px solid #3a4753;box-shadow:0 12px 34px #000a}
  #nb .menu button{display:block;width:100%;padding:10px 14px;border-radius:5px;outline-offset:-3px}
  #nb .menu button:hover,#nb .menu button:focus{background:#ffffff1c;color:#fff}
  #nb .toast{position:absolute;left:50%;bottom:130px;transform:translateX(-50%);padding:11px 20px;border-radius:8px;background:#dfe6ec;color:#090c10;z-index:4}
  #nb .song .t button,#nb .song .a button{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #nb .song span button:hover{text-decoration:underline}
  #nb .end{display:flex;justify-content:flex-end;align-items:center;gap:10px}
  #nb .end input{max-width:130px}
  #nb .end svg.v{width:20px;height:20px;fill:#a9b6c1;flex:none}
  #nb .web,#nb .site{display:none}
  #nb.web{grid-template:auto minmax(0,1fr)/1fr}
  #nb.web>nav,#nb.web>main,#nb.web>footer{display:none}
  #nb.web>.web{display:flex;gap:14px;align-items:center;padding:10px 26px;background:#05070a}
  #nb .web span{flex:1;color:#a9b6c1}
  #nb.web>.site{display:grid;place-items:center;color:#a9b6c1;min-height:0}`;

  let root,
    nav,
    listE,
    kindsE,
    findE,
    siteE,
    foot,
    open = false,
    rode = false,
    web = false,
    login = false,
    started = false,
    user = null,
    failed = '';
  // at: the page shown; trail: the ones Back returns to; data: the list as SoundCloud last gave it, known: its mark
  let shownSp = '',
    menu = null,
    toastE,
    gone = 0,
    at = { path: '/discover', kind: 'sounds', words: '', when: 0, long: 0 },
    trail = [],
    data = null,
    known = '',
    asked = 0,
    moreAt = 0,
    looks = [],
    drag = false;
  const mine = p => TABS.some(t => t[2] && t[1] == p),
    closed = () => user === false && mine(at.path),
    finding = () => at.path.startsWith('/search'),
    near = p => NB.near(p, ARTIST, SONG);

  // ---- opening and closing: opened while riding, closing rides on; opened from a menu, closing returns there ----
  const show = v => {
    if (v == open || !root) return;
    shut();
    open = v;
    root.classList.toggle('on', v);
    if (!v) {
      site(false);
      api?.sc({ do: 'queueOff' });
      api?.sc({ do: 'rest' });
      document.activeElement?.blur?.();
      if (rode) NB.resume();
      rode = false;
      return;
    }
    rode = NB.riding();
    if (rode) NB.pause();
    if (!started) {
      started = true;
      asked = performance.now();
    }
    api?.sc({ do: 'start' });
    draw();
    player();
    (at.path == LOOK ? nav.querySelector('[aria-current=true]') : findE.input).focus({ preventScroll: true });
    tick();
  };
  NB.musicShow = show;
  NB.musicOpen = () => open;
  NB.open = () => show(true);
  NB.close = () => {
    rode = false;
    show(false);
  };
  // SoundCloud's own website, for signing in and for everything this page does not have
  const place = () => {
    if (web && open) {
      const r = siteE.getBoundingClientRect();
      api?.place({ x: r.x, y: r.y, width: r.width, height: r.height });
    }
  };
  function site(on) {
    if (on == web) return;
    shut();
    web = on;
    root.classList.toggle('web', on);
    if (on) {
      api?.sc({ do: 'queueOff' });
      return place();
    }
    login = false;
    api?.place(null);
    if (open) {
      load();
      root.focus();
    }
  }
  const signIn = () => {
      login = true;
      site(true);
      setTimeout(() => login && api?.sc({ do: 'login' }), 400);
    },
    signed = f => (user === false ? signIn() : f());

  // ---- going through SoundCloud ----
  function load() {
    data = null;
    known = '';
    moreAt = 0;
    asked = performance.now();
    shut();
    if (at.path != QUEUE) api?.sc({ do: 'queueOff' });
    if (at.path != LOOK && at.path != SPOT && at.path != QUEUE && !closed()) api?.sc({ do: 'go', path: at.path });
    draw();
  }
  function go(next, keep = true) {
    if (keep) {
      trail.push(at);
      if (trail.length > 40) trail.shift();
    }
    at = { ...at, words: '', when: 0, long: 0, ...next };
    findE.input.value = at.words;
    load();
    listE.scrollTop = 0;
  }
  const search = (words, kind, when = 0, long = 0) =>
    go(
      {
        path: `/search${kind && '/' + kind}?q=${encodeURIComponent(words).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16))}${kind == 'sounds' && when ? '&filter.created_at=' + WHEN[when][1] : ''}${kind == 'sounds' && long ? '&filter.duration=' + LONG[long][1] : ''}`,
        kind,
        words,
        when,
        long,
      },
      !finding(),
    );
  const spot = () => NB.G.nbSrc == 'sp',
    back = () => {
      const t = trail.pop();
      if (t) go(t, false);
      return !!t;
    },
    press = n => (spot() ? api?.sp({ do: n }) : api?.sc({ do: 'press', n }));
  const again = () => {
    failed = '';
    asked = performance.now();
    api?.sc({ do: 'again' });
    draw();
  };

  // ---- what can be done with a song, a playlist or an artist ----
  const toast = text => {
    toastE.textContent = text;
    toastE.hidden = false;
    clearTimeout(gone);
    gone = setTimeout(() => (toastE.hidden = true), 2200);
  };
  function shut() {
    if (!menu) return false;
    const { box, from } = menu;
    menu = null;
    box.remove();
    if (from.isConnected && open && !web) from.focus({ preventScroll: true });
    return true;
  }
  const DONE = {
    like: ['Liked', 'Like removed'],
    repost: ['Reposted', 'Repost removed'],
    follow: ['Following', 'No longer following'],
    queue: ['Added to Next up'],
  };
  async function act(x, what) {
    const page = at,
      r = await api?.sc({ do: 'act', id: x.id || 0, what });
    if (page !== at || !open) return;
    if (!r) return toast('SoundCloud does not offer that here');
    if (what == 'station') return go({ path: r.path });
    if (what == 'playlist') return site(true);
    const k = what == 'repost' ? 'reposted' : 'on',
      was = what != 'queue' && !!x[k];
    if (what != 'queue') {
      x[k] = !was;
      draw();
    }
    toast(DONE[what][was ? 1 : 0]);
  }
  // ---- Spotify: the app on this PC plays, this page shows and steers it ----
  const openApp = async words => {
    if ((await api?.sp({ do: 'open', words })) === false) toast('The Spotify app is not on this PC');
  };
  function spotify() {
    const s = spot() ? NB.now : null,
      T = el('div', 'top'),
      r = el('div'),
      b = el('div', 'acts'),
      add = (cls, n, f) => {
        const e = btn(cls, n, f);
        e.dataset.f = 'sp' + b.children.length;
        b.append(e);
      },
      had = listE.contains(document.activeElement) && document.activeElement.dataset.f;
    const head = s
        ? s.title
        : !spot()
          ? 'Play with Spotify'
          : NB.spotify == 'broken'
            ? 'Windows does not answer'
            : NB.spotify == 'there'
              ? 'Spotify is ready'
              : 'Spotify is not open',
      text = s
        ? s.artist
        : !spot()
          ? 'Your Spotify app plays, the phone shows the song and your song buttons work.'
          : NB.spotify == 'broken'
            ? 'The mod could not ask Windows about Spotify. Choose Spotify again to try once more.'
            : NB.spotify == 'there'
              ? 'Pick a song in the Spotify app, then come back.'
              : 'Open the app and start a song.';
    r.append(el('h2', '', head), el('p', '', text));
    if (!spot())
      add('solid', 'Use Spotify', () => {
        NB.source('sp');
        draw();
      });
    add(spot() ? 'solid' : 'plain', 'Open the Spotify app', () => openApp(''));
    if (spot())
      add('plain', 'Use SoundCloud', () => {
        NB.source('sc');
        draw();
      });
    r.append(b);
    let pic = el('span', 'none');
    if (s && NB.art) {
      pic = el('img');
      pic.alt = '';
      pic.src = NB.art;
    }
    T.append(pic, r);
    listE.replaceChildren(
      T,
      el(
        'p',
        'about',
        'Search, playlists, likes and the volume stay in the Spotify app. You can also pick songs on your real phone: in Spotify, choose this PC as the device.\nStart a song on SoundCloud and the phone goes back to SoundCloud.',
      ),
    );
    if (had) [...listE.querySelectorAll('[data-f]')].find(e => e.dataset.f == had)?.focus({ preventScroll: true });
  }
  const copy = p => {
    api?.sc({ do: 'copy', path: p });
    toast('Link copied');
  };
  function more(x, from) {
    shut();
    const box = el('div', 'menu'),
      add = (n, f) =>
        box.append(
          btn('', n, () => {
            shut();
            f();
          }),
        ),
      need = (n, w) => add(n, () => signed(() => act(x, w)));
    need(x.on ? 'Remove the like' : 'Like', 'like');
    add('Add to Next up', () => act(x, 'queue'));
    if (x.kind == 'track') {
      need('Add to playlist', 'playlist');
      need('Repost', 'repost');
      add('Go to station', () => act(x, 'station'));
      add('Song page', () => go({ path: x.href }));
    }
    if (x.by) add('Artist page', () => go({ path: x.by }));
    add('Copy link', () => copy(x.href));
    root.append(box);
    const r = from.getBoundingClientRect();
    box.style.left = Math.max(8, Math.min(r.right - box.offsetWidth, innerWidth - box.offsetWidth - 8)) + 'px';
    box.style.top = Math.max(8, Math.min(r.bottom + 4, innerHeight - box.offsetHeight - 8)) + 'px';
    menu = { box, from };
    box.firstChild.focus();
  }
  const ico = (n, label, f, on, key) => {
    const b = btn('ico' + (on ? ' on' : ''), null, f);
    face(b, n, label);
    if (key) b.dataset.f = key;
    return b;
  };
  // the buttons under a page's title
  function acts(x, path) {
    const b = el('div', 'acts'),
      add = (n, f, on) => {
        const e = btn('plain' + (on ? ' on' : ''), n, f);
        e.dataset.f = 'act' + b.children.length;
        b.append(e);
      },
      need = (n, w, on) => add(n, () => signed(() => act(x, w)), on);
    if (x.play) b.append(btn('solid', x.song ? 'Play' : 'Play all', () => signed(() => api?.sc({ do: 'playTop' }))));
    if (x.artist) {
      need(x.on ? 'Following' : 'Follow', 'follow', x.on);
      add('Station', () => act(x, 'station'));
    } else {
      need(x.on ? 'Liked' : 'Like', 'like', x.on);
      add('Add to Next up', () => act(x, 'queue'));
    }
    if (x.song) {
      need('Add to playlist', 'playlist');
      need(x.reposted ? 'Reposted' : 'Repost', 'repost', x.reposted);
      add('Station', () => act(x, 'station'));
    }
    add('Copy link', () => copy(path));
    return b;
  }
  // the choices above the list: kinds of a search with its filters, pages of an artist or a song
  function chips() {
    const n = near(at.path),
      out = [],
      add = (name, on, f, k) => {
        const b = btn('', name, f);
        b.dataset.k = k;
        b.setAttribute('aria-pressed', on);
        out.push(b);
      },
      had = [...kindsE.children].indexOf(document.activeElement);
    if (finding()) {
      for (const [name, k] of FIND) add(name, at.kind == k, () => search(at.words, k), k);
      if (at.kind == 'sounds') {
        add('Added: ' + WHEN[at.when][0], false, () => search(at.words, 'sounds', (at.when + 1) % WHEN.length, at.long), 'when');
        add('Length: ' + LONG[at.long][0], false, () => search(at.words, 'sounds', at.when, (at.long + 1) % LONG.length), 'long');
      }
    } else if (n) for (const [name, p] of n.tabs) add(name, at.path == n.root + p, () => go({ path: n.root + p }, false), p);
    kindsE.hidden = !out.length;
    kindsE.replaceChildren(...out);
    if (had >= 0) out[Math.min(had, out.length - 1)]?.focus({ preventScroll: true });
  }
  function said(x, out) {
    out.push(
      el('h3', '', 'Comments'),
      btn('plain', 'Write a comment', () => signed(() => site(true))),
    );
    if (!x.said.length) out.push(el('div', 'note', 'No comments to show.'));
    for (const c of x.said) {
      const e = el('div', 'said'),
        r = el('div'),
        s = el('small');
      s.append(btn('', c.who, () => go({ path: c.by })));
      if (c.at)
        s.append(
          ' at ',
          btn('', c.at, () => signed(() => api?.sc({ do: 'said', id: c.id }))),
        );
      s.append(' · ' + c.when);
      r.append(s, el('p', '', c.text));
      e.append(cover(c.cover, 't50x50'), r);
      out.push(e);
    }
  }

  function cover(u, size) {
    if (!u) return el('span', 'none');
    const i = el('img');
    i.loading = 'lazy';
    i.alt = '';
    i.src = '/nbcover?u=' + encodeURIComponent(u.replace(/-(t\d+x\d+|large|small|badge)(?=\.\w+$)/, '-' + size));
    return i;
  }
  function draw() {
    const path = at.path;
    for (const b of nav.querySelectorAll('[data-p]')) b.setAttribute('aria-current', b.dataset.p == path);
    chips();
    findE.form.hidden = path == LOOK;
    findE.back.hidden = !trail.length;
    nav.querySelector('.in').hidden = user !== false || path == SPOT;
    if (document.activeElement !== findE.input || !findE.input.value)
      findE.input.placeholder = path == SPOT ? 'Search in the Spotify app' : 'Search SoundCloud';
    findE.input.setAttribute('aria-label', findE.input.placeholder);
    if (path == LOOK) return phone();
    looks = [];
    if (path == SPOT) return spotify();
    const say = (text, ...l) => {
        const n = el('div', 'note', text);
        if (l.length) n.append(el('br'), ...l);
        listE.replaceChildren(n);
      },
      original = () => btn('plain', 'Open the SoundCloud website', () => site(true));
    if (failed) return say(failed, btn('solid', 'Try again', again));
    if (closed())
      return say(
        'Sign in to SoundCloud to see this. You sign in on SoundCloud’s own page, the mod never sees your password.',
        btn('solid', 'Sign in', signIn),
      );
    if (!data || data.loading) {
      const slow = performance.now() - asked > 15000;
      return say(slow ? 'SoundCloud is slow to answer.' : 'Loading…', ...(slow ? [original()] : []));
    }
    if (path == QUEUE && !data.items.length)
      return say('Nothing in Next up. Choose “Add to Next up” on a song, or start a playlist.');
    if (!data.items.length && !data.top)
      return say(finding() ? `Nothing found for “${at.words}”.` : 'Nothing here yet.', original());
    const had = listE.contains(document.activeElement) && document.activeElement.dataset.f,
      y = listE.scrollTop,
      out = [];
    if (data.top) {
      const x = data.top,
        T = el('div', 'top' + (x.artist ? ' artist' : '')),
        r = el('div'),
        p = el('p');
      p.append(x.by ? btn('', x.sub, () => go({ path: x.by })) : x.sub || '');
      const facts = [x.info && !x.song ? x.info + ' songs' : '', ...(x.stats || [])].filter(Boolean).join(' · ');
      if (facts) p.append((x.sub ? ' · ' : '') + facts);
      r.append(el('h2', '', x.title), p);
      r.append(acts(x, path));
      T.append(cover(x.cover, 't300x300'), r);
      out.push(T);
      if (x.about) out.push(el('p', 'about', x.about));
      if (x.song) said(x, out);
    } else
      out.push(
        el(
          'h2',
          '',
          finding()
            ? `Results for “${at.words}”`
            : TABS.find(t => t[1] == path)?.[0] || near(path)?.tabs.find(t => near(path).root + t[1] == path)?.[0] || 'Music',
        ),
      );
    if (path == QUEUE)
      out.push(
        btn('plain', 'Clear', () => {
          api?.sc({ do: 'queue', what: 'clear' });
          toast('Next up cleared');
        }),
      );
    let group = '',
      box = null;
    for (const x of data.items) {
      if (x.group && x.group != group) {
        group = x.group;
        out.push(el('h3', '', group));
        box = null;
      }
      const want = x.kind == 'list' ? 'tiles' : 'rows',
        now = path == QUEUE ? x.now && !!NB.now : !!NB.now?.href && NB.now.href == x.href,
        b = btn(x.kind == 'list' ? 'tile' : 'hit', null, () =>
          x.kind != 'track'
            ? go({ path: x.href })
            : signed(() =>
                NB.now?.href == x.href
                  ? press('play')
                  : api?.sc(path == QUEUE ? { do: 'queue', id: x.id, what: 'play' } : { do: 'play', id: x.id }),
              ),
        );
      if (box?.className != want) out.push((box = el('div', want)));
      b.dataset.f = x.href;
      if (x.kind == 'list') {
        b.append(cover(x.cover, 't200x200'), el('span', 't', x.title), el('span', 'a', x.artist));
        const c = el('div', 'cell'),
          m = ico('more', 'More', () => more(x, m), false, x.href + '|more');
        c.append(b, m);
        box.append(c);
        continue;
      }
      const r = el('div', 'row' + (x.kind == 'artist' ? ' artist' : '') + (now ? ' now' : '')),
        s = el('span'),
        side = el('span', 'side');
      side.append(el('span', '', x.info));
      r.dataset.h = x.href;
      s.append(el('span', 't', x.title));
      if (x.artist) s.append(el('span', 'a', x.artist));
      b.append(cover(x.cover, 't120x120'), s);
      if (x.kind == 'artist') {
        const f = btn('', x.on ? 'Following' : 'Follow', () => signed(() => act(x, 'follow')));
        f.dataset.f = x.href + '|follow';
        side.append(f);
      } else {
        side.append(ico('like', x.on ? 'Remove the like' : 'Like', () => signed(() => act(x, 'like')), x.on, x.href + '|like'));
        const m =
          path == QUEUE
            ? ico('remove', 'Remove from Next up', () => api?.sc({ do: 'queue', id: x.id, what: 'remove' }))
            : ico('more', 'More', () => more(x, m), false, x.href + '|more');
        side.append(m);
      }
      r.append(b, side);
      box.append(r);
    }
    listE.replaceChildren(...out);
    listE.scrollTop = y;
    if (had) [...listE.querySelectorAll('[data-f]')].find(e => e.dataset.f == had)?.focus({ preventScroll: true });
  }
  // asks for the list while the page is open; only a changed one comes back
  let asking = false;
  async function tick() {
    if (!open || web || asking || !api || at.path == LOOK || at.path == SPOT || closed() || failed) return;
    const want = at;
    asking = true;
    try {
      const r = await api.sc({ do: 'list', have: known, view: at.path == QUEUE ? QUEUE : '' });
      if (r && want === at) {
        if (r.key != known) {
          known = r.key;
          data = r.list;
          draw();
        } else if (!data?.items.length && performance.now() - asked > 15000 && !listE.querySelector('button')) draw();
      }
    } catch {}
    asking = false;
    if (
      at.path != QUEUE &&
      (data?.items.length || data?.top?.said?.length) &&
      data.items.length < 300 &&
      (data.top?.said?.length || 0) < 300 &&
      listE.scrollTop + listE.clientHeight > listE.scrollHeight - 900 &&
      performance.now() - moreAt > 1500
    ) {
      moreAt = performance.now();
      api.sc({ do: 'more' });
    }
  }

  // ---- the look of the phone ----
  function phone() {
    const l = NB.look(),
      had = document.activeElement?.dataset?.f,
      y = listE.scrollTop,
      set = (k, v) => {
        NB.G[k] = v;
        NB.save();
        NB.paint();
        phone();
      },
      canvas = w => {
        const c = el('canvas');
        c.width = w;
        c.height = (w * 462) / 1024;
        return c;
      },
      big = canvas(1024),
      glass = el('div', 'glass'),
      grid = el('div', 'looks'),
      out = [el('h2', '', 'Phone display'), glass, el('h3', '', 'Layout'), grid];
    glass.append(big);
    looks = [[big, null]];
    const add = (box, f, on, ...inner) => {
      const b = btn('', null, f);
      b.dataset.f = box.dataset.k + inner.at(-1);
      b.setAttribute('aria-pressed', on);
      b.append(...inner);
      box.append(b);
    };
    grid.dataset.k = 'l';
    for (const [k, n] of Object.entries(NB.LAYOUT)) {
      const c = canvas(512);
      looks.push([c, k]);
      add(grid, () => set('nbPhLay', k), k == l.layout, c, n);
    }
    const pick = title => {
        const p = el('div', 'pick');
        p.dataset.k = title;
        out.push(el('h3', '', title), p);
        return p;
      },
      colours = pick('Colour'),
      backs = pick('Background'),
      times = pick('Song position');
    for (const [k, n] of Object.entries(NB.COLOUR)) {
      const s = el('s');
      s.style.background = k == 'auto' ? 'conic-gradient(#ff5500,#ffc23d,#3ddc84,#4aa3ff,#a974ff,#ff5500)' : n;
      add(colours, () => set('nbPhCol', k), k == l.colour, s, k == 'auto' ? n : k[0].toUpperCase() + k.slice(1));
    }
    for (const [k, n] of Object.entries(NB.BACK)) add(backs, () => set('nbPhBack', k), k == l.back, n);
    for (const [k, n] of [
      [true, 'Show'],
      [false, 'Hide'],
    ])
      add(times, () => set('nbPhTime', k), k == l.time, n);
    listE.replaceChildren(...out);
    listE.scrollTop = y;
    preview();
    if (had) [...listE.querySelectorAll('[data-f]')].find(e => e.dataset.f == had)?.focus({ preventScroll: true });
  }
  function preview() {
    const l = NB.look();
    for (const [c, k] of looks) {
      const g = c.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      g.scale(c.width / 1024, c.width / 1024);
      NB.drawSong(g, NB.demo(), k ? { ...l, layout: k } : l, 462, NB.turn);
    }
  }

  // ---- the player along the bottom ----
  function player() {
    const s = NB.now,
      f = foot,
      art = (s && NB.art) || '';
    const name = (e, text, p) => {
      const k = text + p;
      if (e.dataset.n == k) return;
      e.dataset.n = k;
      e.replaceChildren(p ? btn('', text, () => go({ path: p })) : text);
    };
    name(f.t, s ? s.title : 'No song yet', s?.href || '');
    name(f.a, s ? s.artist : 'Pick one, it plays on while you ride', s?.href ? '/' + s.href.split('/')[1] : '');
    if (document.activeElement !== f.vol) f.vol.value = NB.G?.nbVol ?? 1;
    if (f.src !== art) {
      f.src = art;
      f.img.hidden = !art;
      f.none.hidden = !!art;
      if (art) f.img.src = art;
    }
    face(f.play, s && !s.paused ? 'pause' : 'play', s && !s.paused ? 'Pause' : 'Play');
    f.like.hidden = !s || spot();
    f.vol.disabled = spot();
    f.like.classList.toggle('on', !!s?.liked);
    face(f.like, 'like', s?.liked ? 'Remove the like' : 'Like');
    f.shuffle.classList.toggle('on', !!s?.shuffle);
    face(f.shuffle, 'shuffle', s?.shuffle ? 'Shuffle: on' : 'Shuffle: off');
    f.repeat.classList.toggle('on', !!s?.repeat);
    f.repeat.classList.toggle('one', s?.repeat == 'one');
    face(f.repeat, 'repeat', 'Repeat: ' + (s?.repeat == 'one' ? 'this song' : s?.repeat || 'off'));
    for (const b of [f.play, f.next, f.prev, f.shuffle, f.repeat])
      b.disabled = !s || (b === f.shuffle && !!s.off?.includes('shuffle')) || (b === f.repeat && !!s.off?.includes('repeat'));
    f.at.disabled = !s?.dur;
    if (!drag) f.at.value = s?.dur ? s.pos / s.dur : 0;
    f.from.textContent = s?.dur ? NB.time(drag ? f.at.value * s.dur : s.pos) : '';
    f.to.textContent = s?.dur ? NB.time(s.dur) : '';
    if (at.path != QUEUE)
      for (const r of listE.querySelectorAll('.row[data-h]')) r.classList.toggle('now', !!s?.href && r.dataset.h == s.href);
    if (looks.length && open) preview();
  }
  const seek = k => {
    spot() ? api?.sp({ do: 'seek', k }) : api?.sc({ do: 'seek', k });
    if (NB.now) {
      NB.now.pos = k * NB.now.dur;
      player();
    }
  };
  // news from the website: an error, a fresh start, who is signed in, the song
  NB.musicHeard = x => {
    if (!root) return;
    if (x.spotify || !Object.keys(x).length) {
      const k = JSON.stringify([NB.G.nbSrc, NB.spotify, NB.now?.title, NB.now?.artist, NB.art.length]);
      if (open && at.path == SPOT && k != shownSp) {
        shownSp = k;
        draw();
      }
      if (open) player();
      return;
    }
    if (x.error) {
      failed = x.error;
      siteE.textContent = x.error;
      if (open) draw();
      return;
    }
    if (x.ready) {
      siteE.textContent = '';
      const f = failed;
      failed = '';
      if (f || (at.path != '/discover' && !web)) load();
      return;
    }
    if (typeof x.user == 'boolean' && x.user !== user) {
      const out = user === false;
      user = x.user;
      if (user && login) {
        login = false;
        if (web) site(false);
      } else if (user && out && mine(at.path)) load();
      else if (open) draw();
    }
    if (open) player();
  };

  // ---- keys and controller: arrows and cross go to the nearest button in that direction ----
  const all = () => [...(menu ? menu.box : root).querySelectorAll('button,input')].filter(e => !e.disabled && e.offsetParent);
  function move(dx, dy) {
    const a = document.activeElement,
      from = a !== root && root.contains(a) && a.offsetParent ? a.getBoundingClientRect() : null;
    if (!from) return all()[0]?.focus();
    if (dx && a === foot.at) return seek(Math.min(1, Math.max(0, (NB.now.pos + dx * 10) / NB.now.dur)));
    if (dx && a === foot.vol) {
      a.value = +a.value + dx * 0.05;
      return a.oninput();
    }
    let best = null,
      low = Infinity;
    for (const e of all()) {
      if (e === a) continue;
      const r = e.getBoundingClientRect(),
        ahead = dx > 0 ? r.left - from.right : dx < 0 ? from.left - r.right : dy > 0 ? r.top - from.bottom : from.top - r.bottom;
      if (ahead < -6) continue;
      const beside = dx
          ? Math.max(0, r.top - from.bottom, from.top - r.bottom)
          : Math.max(0, r.left - from.right, from.left - r.right),
        aside = dx ? Math.abs(r.top + r.bottom - from.top - from.bottom) / 2 : Math.abs(r.left - from.left),
        d = Math.max(0, ahead) + (beside ? 200 + beside * 3 : 0) + aside * 0.2;
      if (d < low) {
        low = d;
        best = e;
      }
    }
    if (best) {
      best.focus({ preventScroll: true });
      if (listE.contains(best)) best.scrollIntoView({ block: 'nearest' });
      if (dy < 0 && best === listE.querySelector('button')) listE.scrollTop = 0;
    }
  }
  const step = d => {
    const l = [...nav.querySelectorAll('[data-p]')],
      n =
        l[
          (Math.max(
            0,
            l.findIndex(b => b.dataset.p == at.path),
          ) +
            d +
            l.length) %
            l.length
        ];
    n.focus();
    n.click();
  };
  let held = 0,
    stick = '';
  NB.musicPad = n => {
    if (web) {
      if (n == 1 || n == 9) site(false);
      return;
    }
    if (n >= 12 && n <= 15) {
      held = performance.now() + 380;
      return move(n == 14 ? -1 : n == 15 ? 1 : 0, n == 12 ? -1 : n == 13 ? 1 : 0);
    }
    if (n == 0) {
      if (root.contains(document.activeElement)) document.activeElement.click();
    } else if (n == 1) shut() || back() || show(false);
    else if (n == 9) show(false);
    else if (n == 4 || n == 5) step(n == 4 ? -1 : 1);
    else if (NB.now && (n == 3 || n == 6 || n == 7)) press(n == 3 ? 'play' : n == 6 ? 'prev' : 'next');
  };
  // the stick, and a cross that is held
  function pads() {
    if (!open || web) return;
    const p = [...(navigator.getGamepads?.() || [])].find(p => p && p.buttons.length > 9);
    if (!p) return;
    const x = p.axes[0] || 0,
      y = p.axes[1] || 0,
      cross = [12, 13, 14, 15].find(i => p.buttons[i]?.pressed),
      s = Math.max(Math.abs(x), Math.abs(y)) > 0.6 ? (Math.abs(x) > Math.abs(y) ? (x > 0 ? 15 : 14) : y > 0 ? 13 : 12) : 0,
      n = cross || s,
      t = performance.now();
    if (!n) {
      stick = '';
      return;
    }
    const fresh = !cross && stick !== s;
    stick = cross ? '' : s;
    if (!fresh && t < held) return;
    held = t + (fresh ? 380 : 110);
    move(n == 14 ? -1 : n == 15 ? 1 : 0, n == 12 ? -1 : n == 13 ? 1 : 0);
  }
  NB.musicKey = e => {
    if (e.code == 'Escape') {
      e.preventDefault();
      if (!e.repeat) web ? site(false) : shut() || show(false);
      return;
    }
    if (web) return;
    const a = document.activeElement,
      typing = a === findE.input,
      d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code];
    if (d && !(typing && d[0])) {
      e.preventDefault();
      move(...d);
    } else if (e.code == 'Tab') {
      e.preventDefault();
      const l = all();
      l[(l.indexOf(a) + (e.shiftKey ? -1 : 1) + l.length) % l.length]?.focus();
    }
  };

  function build() {
    const st = el('style');
    st.textContent = css;
    document.head.append(st);
    root = el('div');
    root.id = 'nb';
    root.tabIndex = -1;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Music');
    nav = el('nav');
    nav.append(el('b', '', 'Music'));
    for (const [n, path] of [...TABS, ['Spotify', SPOT], ['Phone display', LOOK]]) {
      const b = btn('', n, () => {
        trail = [];
        go({ path }, false);
      });
      b.dataset.p = path;
      nav.append(b);
    }
    const inn = btn('low in', 'Sign in', signIn);
    inn.hidden = true;
    nav.append(
      el('i'),
      inn,
      btn('low', 'SoundCloud website', () => site(true)),
      btn('low', 'Return to game (F8)', () => show(false)),
    );
    const main = el('main'),
      input = el('input');
    findE = { form: el('form', 'find'), input, back: btn('plain', '‹ Back', back) };
    Object.assign(input, {
      type: 'search',
      placeholder: 'Search SoundCloud',
      autocomplete: 'off',
      spellcheck: false,
      maxLength: 80,
    });
    input.setAttribute('aria-label', 'Search SoundCloud');
    const s = btn('solid', 'Search', null);
    s.type = 'submit';
    findE.form.append(findE.back, input, s);
    findE.form.onsubmit = e => {
      e.preventDefault();
      const w = input.value.trim();
      if (at.path == SPOT) openApp(w);
      else if (w) search(w, at.kind);
    };
    kindsE = el('div', 'kinds');
    listE = el('div', 'list');
    main.append(findE.form, kindsE, listE);
    const f = (foot = {
      img: el('img'),
      none: el('span', 'none'),
      t: el('span', 't'),
      a: el('span', 'a'),
      at: el('input'),
      vol: el('input'),
      from: el('output'),
      to: el('output'),
    });
    for (const [n, l] of [
      ['like', 'Like'],
      ['shuffle', 'Shuffle'],
      ['prev', 'Previous song'],
      ['play', 'Play'],
      ['next', 'Next song'],
      ['repeat', 'Repeat'],
    ])
      f[n] = ico(n, l, () => press(n));
    f.play.classList.add('big');
    const box = (cls, ...l) => {
        const e = el('div', cls);
        e.append(...l);
        return e;
      },
      bar = el('footer');
    f.img.alt = '';
    f.img.hidden = true;
    f.src = '';
    Object.assign(f.at, { type: 'range', min: 0, max: 1, step: 0.001, value: 0 });
    f.at.setAttribute('aria-label', 'Song position');
    f.at.oninput = () => {
      drag = true;
      player();
    };
    f.at.onchange = () => {
      drag = false;
      seek(+f.at.value);
    };
    const loud = icon('sound');
    loud.classList.add('v');
    const texts = box('', f.t, f.a);
    texts.style.minWidth = 0;
    bar.append(
      box('song', box('', f.img, f.none), texts, f.like),
      box('', box('keys', f.shuffle, f.prev, f.play, f.next, f.repeat), box('line', f.from, f.at, f.to)),
      box(
        'end',
        ico('queue', 'Next up', () => nav.querySelector(`[data-p="${QUEUE}"]`).click()),
        loud,
        f.vol,
      ),
    );
    Object.assign(f.vol, { type: 'range', min: 0, max: 1, step: 0.01, value: 1 });
    f.vol.setAttribute('aria-label', 'SoundCloud volume');
    f.vol.title = 'SoundCloud volume';
    f.vol.oninput = () => {
      NB.G.nbVol = +f.vol.value;
      NB.save();
    };
    toastE = el('div', 'toast');
    toastE.hidden = true;
    toastE.setAttribute('role', 'status');
    root.onpointerdown = e => {
      if (menu && !menu.box.contains(e.target)) shut();
    };
    siteE = el('div', 'site', 'Loading SoundCloud…');
    root.append(
      toastE,
      nav,
      main,
      bar,
      box(
        'web',
        btn('plain', '‹ Back to music', () => site(false)),
        el('span', '', 'SoundCloud’s own website'),
        btn('plain', 'Return to game (F8)', () => show(false)),
      ),
      siteE,
    );
    document.body.append(root);
    new ResizeObserver(place).observe(siteE);
    setInterval(tick, 400);
    setInterval(pads, 40);
    setInterval(() => {
      if (open && looks.length && NB.now && !NB.now.paused) {
        NB.turn += 0.14;
        preview();
      }
    }, 100);
  }
  document.readyState == 'loading' ? addEventListener('DOMContentLoaded', build) : build();
})();
