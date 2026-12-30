// Better Nachtbahn, page side: speed effects, song buttons and what is playing. The phone is phone.js, the music page music.js. Loaded before the game's own bundle.
(() => {
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  // 0 up to the start speed, 1 from the full speed on (100 and 300 km/h unless changed), v in m/s
  const line = v => {
    const a = NB.S.from ?? 100,
      b = Math.max(a + 10, NB.S.full ?? 300);
    return clamp((v * 3.6 - a) / (b - a), 0, 1);
  };
  const ramp = v => {
    const t = line(v);
    return t * t * (3 - 2 * t);
  };
  // strength of one effect: speed, times Speed feel, times its own slider
  const part = (v, name) => ramp(v) * NB.S.power * (NB.S[name] ?? 1);
  const wave = (t, f, p) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 1.73 + p * 2.1) * 0.4;

  const NB = (window.NB = {
    S: { power: 1 },
    v: {},
    skyTick() {},
    ramp, // the game bundle points S at its own settings
    // the mod's part of the game's Credits page, above the game's own
    credits:
      () => `<div id="nbcred"><p class="t">Better Nachtbahn</p><p>Version ${NB.version || ''}, an unofficial mod by Johotherealsudo. Free on github.com/Johotherealsudo/better-nachtbahn, the mod's own code under the MIT licence.</p>
      <h3>The game</h3><p>NACHTBAHN is made by MotatoDev and belongs to MotatoDev: motatodev.itch.io/nachtbahn. Without it there would be nothing to make better. MotatoDev has nothing to do with this mod.</p>
      <h3>New in the mod</h3><p>Speed feel, dusk and night skies, SoundCloud and Spotify on the phone, multiplayer for four and the computer riders.</p>
      <h3>Parts by others</h3><p>The addresses the ad blocker knows: EasyList, EasyPrivacy and EasyList Germany by The EasyList authors (easylist.to), Creative Commons Attribution-ShareAlike 3.0.</p>
      <p>Music comes from SoundCloud or from the player's own Spotify app. Both belong to their owners and have nothing to do with this mod. The songs belong to their artists.</p></div><h3 class="nbgame">The game's own credits</h3>`,
    // the update button, in Settings, Game and, when there is something new, in the main menu
    up: { state: 'idle' },
    // the game builds these rows for two pages, the settings and its own music page; only the settings show them
    upPanels: [],
    get upPanel() {
      return NB.upPanels.find(p => p.pg?.id == 'p-settings');
    },
    upRows: panel => {
      NB.upPanels.push(panel);
      return [
        { t: 'head', n: 'Better Nachtbahn' },
        {
          k: 'nbVer',
          t: 'act',
          n: 'Version of the mod',
          v: () => NB.version,
          d: () =>
            'The version of Better Nachtbahn you are playing. New versions are on github.com/Johotherealsudo/better-nachtbahn.',
          f() {},
        },
        {
          k: 'nbUp',
          t: 'act',
          n: 'Update the mod',
          v: () =>
            ({
              checking: 'Looking…',
              none: 'Up to date',
              failed: 'No answer',
              found: 'Update now',
              game: 'Update the game first',
              loading: 'Updating…',
              broken: 'Try again',
              done: 'Updated',
            })[NB.up.state] || 'Look now',
          d: () =>
            ({
              found: `Version ${NB.up.next} is there. The game closes and opens again by itself after about half a minute. Settings and scores stay.`,
              game: `Version ${NB.up.next} needs NACHTBAHN ${NB.up.needs}. Update the game above, then install the mod again with the command from its page.`,
              loading: 'The game closes now and opens again by itself.',
              broken: `Version ${NB.up.next} could not be installed. Check the internet connection and try again.`,
              none: 'You have the newest version of the mod.',
              failed: 'GitHub could not be reached. Check the internet connection and try again.',
              done: `The mod is now version ${NB.version}.`,
            })[NB.up.state] || 'Looks for a newer version of the mod on GitHub.',
          f: () => NB.upGo(),
        },
      ];
    },
    upGo() {
      if (NB.mp?.game && NB.mp.game.mode() != 'menu')
        return NB.upPanel?.say('End the ride first: the mod is never updated while you ride.');
      return window.nbmod?.up(['found', 'broken'].includes(NB.up.state) ? 'go' : 'look');
    },
    upNews(x) {
      if (!x) return;
      NB.up = x;
      const p = NB.upPanel,
        b = document.querySelector('#p-start [data-a=nbup]');
      p?.sync();
      if (p?.cur?.k == 'nbUp') p.tell(p.cur);
      if (b) {
        b.hidden = !['found', 'loading', 'broken'].includes(x.state);
        b.textContent = x.state == 'loading' ? 'Updating…' : `Update the mod to ${x.next}`;
      }
    },
    // extra degrees of view
    fovAt: v => Math.min(30, 12 * part(v, 'view')),
    fovNow: 0,
    fovT: 0,
    // the same, eased over time so a crash or a restart does not snap
    fov(v) {
      NB.skyTick();
      NB.wear.tick();
      const now = performance.now(),
        dt = Math.min(0.1, (now - NB.fovT) / 1000);
      NB.fovT = now;
      NB.rd.tick(dt);
      NB.fovNow += (NB.fovAt(v) - NB.fovNow) * (1 - Math.exp(-dt * 4));
      return NB.fovNow + NB.rd.fov();
    },
    blur: v => 1 + 0.7 * part(v, 'blur') + NB.rd.blur(v),
    blurCap: v => 2 + 1.4 * part(v, 'blur') + 2 * NB.rd.blur(v),
    // share of the exposure the road beside the bike gets; the game itself uses .13
    edge: { value: 0.13 },
    edgeAt: v => Math.min(1, 0.13 + 0.32 * part(v, 'edge')),
    // factor on the loudness of the rushing air; the square root makes it audible soon after the start speed
    wind: v => 1 + 1.5 * Math.sqrt(line(v)) * NB.S.power * (NB.S.wind ?? 1),
    // radians; axis 0 pitch, 1 yaw, 2 roll
    shake: (t, v, axis) =>
      [0.0011, 0.0007, 0.0016][axis] * wave(t, [71, 53, 47][axis], axis * 2.3) * part(v, 'shake') + NB.rd.shake(t, v, axis),
    pause() {},
    resume() {},
    riding: () => false,
    open() {},
    old: null, // these and the next line are set by the game bundle
    G: {},
    save() {},
    files: {},
    hush() {},
    title() {},
    vol: () => 1,
    skyShow() {},
    now: null,
    art: '',
    musicOpen: () => false,
    musicShow() {},
    musicHeard() {},
    rev: 0,
    on: false,
    shown: false,
    dirty: true,
    night: false,
  });

  // ---- songs on the controller: three buttons the player chooses in Settings, Controls ----
  const BUTTON = {
    0: 'A',
    1: 'B',
    2: 'X',
    3: 'Y',
    4: 'LB',
    5: 'RB',
    6: 'Left trigger',
    7: 'Right trigger',
    8: 'View',
    9: 'Menu',
    10: 'Left stick press',
    11: 'Right stick press',
    12: 'Cross up',
    13: 'Cross down',
    14: 'Cross left',
    15: 'Cross right',
  };
  const FREE = [3, 4, 5, 10, 13, 14, 15],
    SONG = { nbNext: ['Next song', 'next'], nbPrev: ['Previous song', 'prev'], nbPlay: ['Pause or play music', 'play'] };
  // what a button does for the music; the cross skips as well as long as it has no other song job
  NB.songOf = n => {
    const k = Object.keys(SONG).find(k => NB.G[k] === n);
    return k ? SONG[k][1] : n == 15 ? 'next' : n == 14 ? 'prev' : null;
  };
  NB.pad = n => {
    const s = NB.songOf(n);
    if (!s) return n == 10 || n == 13 ? !!NB.mp?.key(n == 10 ? 'horn' : 0) : false;
    NB.song(s) || NB.files[s]?.();
    return true;
  };
  // gives button n to job k; the job that had it gets the old one. Returns what to tell the player
  NB.setPad = (k, n) => {
    if (!FREE.includes(n)) return `${BUTTON[n] || 'This button'} has a fixed job and cannot be chosen.`;
    const other = Object.keys(SONG).find(x => x != k && NB.G[x] === n);
    if (other) NB.G[other] = NB.G[k];
    NB.G[k] = n;
    NB.save();
    return other ? `${BUTTON[n]} was used for “${SONG[other][0]}”. The two are swapped now.` : '';
  };
  let wait = null;
  NB.padRows = panel =>
    Object.entries(SONG).map(([k, [n]]) => ({
      k,
      t: 'act',
      n,
      v: () => BUTTON[NB.G[k]] || 'Not set',
      f: () => listen(k, panel),
      d: () =>
        'Press Enter, then the new button on the controller. Works while riding, for SoundCloud, Spotify and your own files.' +
        ([4, 5].includes(NB.G[k]) ? ' With the manual gearbox RB and LB change gear, and the cross skips songs.' : ''),
    }));
  function listen(k, panel) {
    done();
    const there = [...(navigator.getGamepads?.() || [])].some(p => p && p.buttons.length > 9); // one that sleeps shows up with its first press
    const el = panel.rows[k].el;
    el.classList.add('wait');
    el.querySelector('output').textContent = 'Press a button';
    panel.say(
      there
        ? 'Press the new button on the controller, or Esc to keep the old one.'
        : 'No controller found yet. Connect it and press the new button, or Esc to keep the old one.',
    );
    wait = { k, panel, el, t: setTimeout(done, 8000) };
    panel.off = () => done(); // the game's own mark for a row that waits, so its help text stays away
  }
  function done(say) {
    if (!wait) return;
    const w = wait;
    wait = null;
    clearTimeout(w.t);
    w.el.classList.remove('wait');
    w.panel.off = null;
    w.panel.sync();
    if (say) w.panel.say(say);
  }
  NB.busy = () => NB.musicOpen() || !!wait || !!NB.mp?.page;
  // sees every press on the controller before the game does; true when it was meant for the mod
  NB.padIn = n => {
    if (wait) {
      done(NB.setPad(wait.k, n));
      return true;
    }
    if (NB.musicOpen()) {
      NB.musicPad(n);
      return true;
    }
    if (NB.mp?.page) {
      NB.mp.pagePad(n);
      return true;
    }
    return false;
  };
  NB.song = () => false;
  if (typeof document === 'undefined') return;

  // the strength chosen in the first version's own menu moves into the game's settings once
  try {
    const o = JSON.parse(localStorage.getItem('nachtbahn.mod'));
    if (o && isFinite(o.power)) NB.old = clamp(+o.power, 0, 1.5);
    localStorage.removeItem('nachtbahn.mod');
  } catch {}

  const api = window.nbmod;
  // which app plays: SoundCloud inside the game, or the Spotify app on this PC. The other one is paused
  const spotify = () => NB.G.nbSrc == 'sp';
  let sp = null,
    songs = { sc: null, sp: null };
  NB.source = to => {
    if (NB.G.nbSrc == to) return;
    const other = songs[to == 'sp' ? 'sc' : 'sp'];
    if (other && !other.paused) to == 'sp' ? api?.nav('play') : api?.sp({ do: 'pause' });
    NB.G.nbSrc = to;
    NB.save();
    follow();
    NB.musicHeard({});
  };
  const follow = () => {
    const on = spotify();
    if (on === sp || (!on && sp === null)) return;
    sp = on;
    if (on) api?.sp({ do: 'start' });
    else
      setTimeout(() => {
        if (!spotify()) {
          songs.sp = null;
          api?.sp({ do: 'stop' });
        }
      }, 1500);
    tell(songs[on ? 'sp' : 'sc'] || { title: '' });
  };
  // next, prev or play; true when a song is there, otherwise the player's own files are meant
  NB.song = s => {
    if (!NB.on) return false;
    spotify() ? api?.sp({ do: s }) : api?.nav(s);
    return true;
  };
  // SoundCloud follows Master volume, Mute and its own slider
  let vol = -1;
  setInterval(() => {
    const k = NB.vol();
    if (k !== vol) api?.vol((vol = k));
    follow();
  }, 100);
  addEventListener('pointerdown', () => done(), true);
  addEventListener('blur', () => done());
  // registered before the game's own listeners: while the page is open no key reaches the game
  for (const type of ['keydown', 'keyup', 'keypress'])
    addEventListener(
      type,
      e => {
        if (e.code == 'F8') {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (type == 'keydown' && !e.repeat) NB.musicShow(!NB.musicOpen());
          return;
        }
        if (wait) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (type == 'keydown' && !e.repeat) done();
          return;
        }
        if (!NB.musicOpen()) return;
        e.stopImmediatePropagation();
        if (type == 'keydown') NB.musicKey(e);
      },
      true,
    );
  // the song as the website or the Spotify app tells it
  const css =
    '#nbcred .t{font-size:30px;font-weight:600;line-height:1.2;color:#fff;margin:0 0 6px}#menu .cred .nbgame{font-size:22px;margin:30px 0 8px;padding-top:22px;border-top:1px solid #ffffff2e}';
  addEventListener('DOMContentLoaded', () => {
    const st = document.createElement('style');
    st.textContent = css + '#menu button[hidden]{display:none}';
    document.head.append(st);
  });
  api?.onClose(() => NB.musicShow(false));
  const tell = x => {
    const was = NB.now;
    NB.now = x.title
      ? {
          title: String(x.title),
          artist: String(x.artist || ''),
          paused: !!x.paused,
          href: x.href || '',
          pos: +x.pos || 0,
          dur: +x.dur || 0,
          liked: !!x.liked,
          shuffle: !!x.shuffle,
          repeat: x.repeat || '',
          off: x.off || [],
        }
      : null;
    const now = NB.now;
    const a = (now && x.cover) || '';
    if (a != NB.art) {
      NB.art = a;
      NB.setCover(null);
      if (a) {
        const i = new Image();
        i.onload = () => {
          if (NB.art == a) {
            NB.setCover(i);
            NB.paint();
            NB.musicHeard({});
          }
        };
        i.src = a;
      }
    }
    if (now && !now.paused) {
      if (!was || was.paused) NB.hush();
      if (was?.title != now.title) NB.title(now);
    }
    NB.paint();
  };
  api?.onState(
    (NB.heard = x => {
      if (x.title !== undefined) {
        const was = songs.sc;
        songs.sc = x.title ? x : null;
        if (spotify() && x.title && !x.paused && was?.paused !== false) NB.source('sc');
        else if (!spotify()) tell(x);
      }
      NB.musicHeard(x);
    }),
  );
  api?.onSpotify(
    (NB.heardSpotify = x => {
      songs.sp = x.title ? x : null;
      NB.spotify = x.broken ? 'broken' : x.none ? 'none' : 'there';
      if (spotify()) tell(x);
      NB.musicHeard({ spotify: true });
    }),
  );
  // a newer version of the mod: one quiet look per start, and none when the player has switched "Look for updates" off
  api?.onUp?.(NB.upNews);
  const begin = setInterval(async () => {
    if (!NB.upPanel || !document.querySelector('#p-start [data-a=nbup]')) return;
    clearInterval(begin);
    const x = await api?.up?.('get');
    NB.upNews(x);
    if (x?.state == 'idle' && (await window.desktop?.update?.auto?.().catch(() => false))) api.up('quiet');
  }, 300);
})();
