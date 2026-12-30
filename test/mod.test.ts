import { expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'fs';
const { patch, PATCHES } = require('../mod/patches.cjs');
(globalThis as any).window = globalThis;
(globalThis as any).addEventListener ??= () => {};
await import('../mod/nb.js');
await import('../mod/ride.js');
await import('../mod/wear.js');
await import('../mod/green.js');
const NB = (globalThis as any).NB,
  hosts = require('../mod/hosts.cjs'),
  k = (x: number) => x / 3.6;
test('anchor missing or doubled stops the build', () => {
  const p = [{ area: 'view', why: 'x', find: 'ab', put: 'c' }];
  expect(() => patch('zz', p)).toThrow();
  expect(() => patch('abab', p)).toThrow();
  expect(patch('ab$&', p)).toBe('c$&');
});
test('fov starts at 100 km/h', () => {
  NB.S.power = 1;
  expect(NB.fovAt(k(100))).toBe(0);
  expect(NB.fovAt(k(60))).toBe(0);
});
test('fov full at 300 km/h', () => {
  NB.S.power = 1;
  expect(NB.fovAt(k(300))).toBeCloseTo(12);
  expect(NB.fovAt(k(400))).toBeCloseTo(12);
});
test('neutral at 0 %', () => {
  NB.S.power = 0;
  for (let v = 0; v < 120; v += 7) {
    expect(NB.fovAt(v)).toBe(0);
    expect(NB.blur(v)).toBe(1);
    expect(NB.blurCap(v)).toBe(2);
    expect(NB.edgeAt(v)).toBe(0.13);
    expect(NB.wind(v)).toBe(1);
    for (const a of [0, 1, 2]) expect(Math.abs(NB.shake(3.3, v, a))).toBe(0);
  }
  NB.S.power = 1;
});
test('ride cam: off changes nothing, on fades in, every slider has its part', () => {
  const rd = NB.rd,
    all = () => [
      rd.fov(),
      rd.up(),
      rd.back(),
      rd.look(),
      rd.lean(),
      rd.deep(),
      rd.blur(k(200)),
      Math.abs(rd.shake(1.234, k(200), 0)),
      rd.lens.value,
      rd.maxV.value - 0.13,
    ];
  NB.G = { nbRide: false };
  rd.tick(1);
  expect(all().every(x => Math.abs(x) < 1e-9)).toBe(true);
  expect(rd.veiled()).toBe(false);
  NB.G.nbRide = true;
  rd.tick(0.1);
  const some = all();
  rd.tick(1);
  all().forEach((x, i) => expect(x).toBeGreaterThan(some[i]));
  expect(rd.veiled()).toBe(true);
  NB.G = { nbRide: true, nbRdLean: 0, nbRdDeep: 0, nbRdBlur: 0, nbRdLens: 0, nbRdShake: 0, nbVeil: 'off' };
  rd.tick(1);
  expect(
    [rd.lean(), rd.deep(), rd.blur(60), rd.lens.value, rd.shake(1.234, 60, 1), rd.fov()].every(x => Math.abs(x) < 1e-9),
  ).toBe(true);
  expect(rd.veiled()).toBe(false);
  NB.G.nbRdLean = 'x';
  expect(rd.lean()).toBeCloseTo(0.24);
  NB.G = { nbRide: false };
  rd.tick(1);
  NB.G = {};
  const list: any[] = [],
    sets: any = { dusk: {}, night: {} };
  NB.looks(list, sets);
  expect(list.length).toBe(7);
  for (const [n] of list) {
    expect(NB.lookNotes[n]).toBeTruthy();
    expect(sets.dusk[n].sat.length + sets.night[n].sat.length).toBe(6);
  }
});
test('each effect has its own slider', () => {
  const all = () => [NB.fovAt(k(300)), NB.blur(k(300)), NB.edgeAt(k(300)), NB.wind(k(300)), Math.abs(NB.shake(3.3, k(300), 0))],
    base = all();
  ['view', 'blur', 'edge', 'wind', 'shake'].forEach((n, i) => {
    NB.S = { power: 1, [n]: 0 };
    all().forEach((x, j) => (j == i ? expect(x).toBeLessThan(base[j]) : expect(x).toBeCloseTo(base[j])));
  });
  NB.S = { power: 1, from: 200, full: 250 };
  expect(NB.fovAt(k(200))).toBe(0);
  expect(NB.fovAt(k(250))).toBeCloseTo(12);
  NB.S = { power: 1, from: 200, full: 150 };
  expect(NB.fovAt(k(199))).toBe(0);
  expect(NB.fovAt(k(210))).toBeCloseTo(12);
  NB.S = { power: 1.5, view: 2, edge: 2, wind: 2 };
  expect(NB.fovAt(k(300))).toBe(30);
  expect(NB.edgeAt(k(300))).toBe(1);
  expect(NB.wind(k(300))).toBe(5.5);
  NB.S = { power: 1 };
});
test('song buttons: chosen, swapped, fixed ones refused', () => {
  NB.G = { nbNext: 5, nbPrev: 4, nbPlay: 3 };
  const got: string[] = [];
  NB.files = { next: () => got.push('next'), prev: () => got.push('prev'), play: () => got.push('play') };
  for (const n of [5, 4, 3, 15, 14]) expect(NB.pad(n)).toBe(true);
  expect(got).toEqual(['next', 'prev', 'play', 'next', 'prev']);
  expect(NB.pad(2)).toBe(false);
  expect(NB.setPad('nbNext', 0)).toContain('fixed job');
  expect(NB.G.nbNext).toBe(5);
  expect(NB.setPad('nbNext', 4)).toContain('swapped');
  expect(NB.G).toEqual({ nbNext: 4, nbPrev: 5, nbPlay: 3 });
  expect(NB.setPad('nbPlay', 15)).toBe('');
  expect(NB.songOf(15)).toBe('play');
  expect(NB.songOf(3)).toBeNull();
});
test('hosts: SoundCloud and its login only', () => {
  for (const u of [
    'https://soundcloud.com/discover',
    'https://secure.soundcloud.com/x',
    'https://accounts.google.com/o',
    'https://accounts.google.de/x',
  ])
    expect(hosts.page(u)).toBe(true);
  for (const u of [
    '',
    'http://soundcloud.com/a',
    'https://soundcloud.com.evil.de/',
    'https://evilsoundcloud.com/',
    'https://accounts.google.evil.de/',
    'about:blank',
    'https://soundcloud.com@evil.de/',
    'javascript:alert(1)',
    'file:///etc/passwd',
    'app://game/index.html',
    'https://soundcloud.com:99/',
  ])
    expect(hosts.page(u)).toBe(false);
  expect(hosts.popup('about:blank')).toBe(true);
  expect(hosts.popup('https://evil.de/')).toBe(false);
  expect(hosts.cover('https://i1.sndcdn.com/a.jpg')).toBe('https://i1.sndcdn.com/a.jpg');
  expect(hosts.cover('https://sndcdn.com.evil.de/a.jpg')).toBeNull();
});
test('ads: ads and trackers are blocked, music and login are not', () => {
  const ad = require('../mod/ads.cjs').load(require('fs').readFileSync(import.meta.dir + '/../mod/ads.txt', 'utf8')),
    r = (url: string, resourceType: string, referrer = 'https://soundcloud.com/') => ad({ url, resourceType, referrer });
  for (const [u, t] of [
    ['https://api-v2.soundcloud.com/audio-ads?x=1', 'xhr'],
    ['https://securepubads.g.doubleclick.net/tag/js/gpt.js', 'script'],
    ['https://www.google-analytics.com/analytics.js', 'script'],
    ['https://telemetry.soundcloud.com/x', 'xhr'],
  ])
    expect([u, r(u, t)]).toEqual([u, true]);
  for (const [u, t] of [
    ['https://api-v2.soundcloud.com/search?q=a', 'xhr'],
    ['https://api-v2.soundcloud.com/media/soundcloud:tracks:1/x/stream/hls', 'xhr'],
    ['https://cf-hls-media.sndcdn.com/media/0/1/a.128.mp3', 'xhr'],
    ['https://i1.sndcdn.com/artworks-a-t500x500.jpg', 'image'],
    ['https://a-v2.sndcdn.com/assets/0-abc.js', 'script'],
    ['https://secure.soundcloud.com/web-auth', 'subFrame'],
    ['https://api-auth.soundcloud.com/oauth/authorize', 'xhr'],
    ['https://dwt.soundcloud.com/js', 'xhr'],
    ['https://accounts.google.com/gsi/client', 'script'],
  ])
    expect([u, r(u, t)]).toEqual([u, false]);
  expect(r('https://www.google-analytics.com/analytics.js', 'script', 'https://accounts.google.com/')).toBe(false);
});
test('name: Better Nachtbahn wherever a player reads it', () => {
  const at = import.meta.dir + '/../',
    old = /NACHTBAHN Mod|nachtbahn-mod/;
  for (const f of [
    'README.md',
    'install.ps1',
    'uninstall.ps1',
    'mod/main.cjs',
    'mod/nb.js',
    'mod/mp.js',
    'mod/sky.js',
    'mod/wear.js',
    'mod/green.js',
    'mod/package.json',
  ])
    for (const l of readFileSync(at + f, 'utf8').split('\n')) if (old.test(l)) expect(l).toContain('$was = ');
  expect(readFileSync(at + 'README.md', 'utf8')).toContain('Johotherealsudo/better-nachtbahn/main/install.ps1');
  NB.version = '1';
  for (const x of ['Better Nachtbahn', 'MotatoDev', 'EasyList']) expect(NB.credits()).toContain(x);
});
test('English only', () => {
  for (const f of [
    'nb.js',
    'phone.js',
    'music.js',
    'site.cjs',
    'main.cjs',
    'hosts.cjs',
    'patches.cjs',
    'bridge.cjs',
    'sky.js',
    'wear.js',
    'green.js',
    'mp.js',
    'signal.cjs',
  ])
    expect(require('fs').readFileSync(import.meta.dir + '/../mod/' + f, 'utf8')).not.toMatch(/[äöüßÄÖÜ]|Zur|lädt| ist | nicht /);
});
test('physics and traffic stay untouched outside multiplayer', () => {
  for (const p of PATCHES) {
    if (p.area == 'multiplayer') continue;
    expect(['view', 'sound', 'phone', 'menu']).toContain(p.area);
    expect(p.put).not.toMatch(/\bX\.\w+\s*[-+*\/]?=(?!=)/);
  }
});

await import('../mod/phone.js');
await import('../mod/music.js');
const site = require('../mod/site.cjs');
test("the phone's looks: unknown values fall back, colours come from the cover", () => {
  NB.G = { nbPhLay: 'toString', nbPhCol: 'x' };
  expect(NB.look()).toEqual({ layout: 'cover', colour: 'auto', back: 'blur', time: true });
  NB.G = { nbPhLay: 'map', nbPhCol: 'pink', nbPhBack: 'light', nbPhTime: false };
  expect(NB.look()).toEqual({ layout: 'map', colour: 'pink', back: 'light', time: false });
  expect(NB.lively([60, 60, 60, 255, 200, 200, 200, 255])).toBe('#ffffff');
  const c = NB.lively([10, 10, 60, 255, 20, 20, 20, 255]);
  expect(parseInt(c.slice(5), 16)).toBeGreaterThan(parseInt(c.slice(1, 3), 16));
  expect(NB.time(83)).toBe('1:23');
  expect(NB.time(3725)).toBe('1:02:05');
  expect(NB.time(NaN)).toBe('0:00');
});
test('the website is only asked for its own addresses and known buttons', () => {
  for (const p of [
    '/discover',
    '/you/likes',
    '/search/sounds?q=night%20drive',
    '/a-b/sets/c_d',
    '/discover/sets/track-stations:293',
    '/search/sounds?q=a&filter.created_at=last_week',
  ])
    expect(site.path(p)).toBe(p);
  for (const p of ['//evil.com', 'https://evil.com', '/a b', "/x'+alert(1)", '/\\evil.com', '', null, 5, '/' + 'a'.repeat(500)])
    expect(site.path(p)).toBeNull();
  for (const x of ['like', 'repost', 'follow', 'queue', 'playlist', 'station']) new Function(site.act('1];alert(1)', x));
  expect(site.act("1'];alert(1)", 'like')).toContain('id=0,');
  for (const x of ['toString', 'x', 'constructor']) {
    expect(site.act(1, x)).toBeNull();
    expect(site.queue(1, x)).toBeNull();
  }
  for (const c of [
    site.QUEUE,
    site.queueOff,
    site.said(2),
    site.queue(1, 'remove'),
    site.queue(1, 'play'),
    site.queue(0, 'clear'),
  ])
    new Function(c);
  expect(site.press('next')).toContain('playControls__next');
  for (const x of ['toString', 'x', 'constructor']) expect(site.press(x)).toBeNull();
  expect(site.play('1];alert(1)')).toContain('nbi="0"');
  expect(site.seek('x)')).toContain('*0,');
  for (const c of [
    site.PLAYER,
    site.LIST,
    site.go('/a'),
    site.more,
    site.play(3),
    site.playTop,
    site.press('like'),
    site.seek(0.5),
    site.login,
  ])
    new Function(c);
});

test("artist and song pages are told apart from lists and SoundCloud's own pages", () => {
  const A = [
      ['', ''],
      ['', '/tracks'],
      ['', '/sets'],
    ],
    S = [
      ['', ''],
      ['', '/recommended'],
      ['', '/sets'],
    ],
    n = (p: string) => NB.near(p, A, S)?.root;
  expect(n('/forss')).toBe('/forss');
  expect(n('/forss/tracks')).toBe('/forss');
  expect(n('/forss/flickermood')).toBe('/forss/flickermood');
  expect(n('/forss/flickermood/recommended')).toBe('/forss/flickermood');
  expect(NB.near('/forss/sets', A, S).tabs).toBe(A);
  expect(NB.near('/forss/flickermood/sets', A, S).tabs).toBe(S);
  for (const p of [
    '/forss/sets/soulhack',
    '/discover',
    '/discover/sets/x',
    '/you/likes',
    '/search?q=a',
    '/search/sounds?q=a',
    '/charts/top',
    'queue',
    'look',
  ])
    expect(n(p)).toBeUndefined();
});

await import('../mod/mp.js');
const mp = NB.mp,
  S = require('../mod/signal.cjs');
test('nothing changes while not connected', () => {
  const X = { s: 0, u: 0, v: 50, thr: 1, brk: 0 },
    l = [X];
  expect(mp.push(X, 0.1)).toBe(0);
  expect(mp.hold()).toBe(false);
  expect(mp.near(l)).toBe(l);
  expect(mp.anchor({}, X)).toBe(X);
  expect(mp.show(0)).toBeFalsy();
  expect(mp.key('horn')).toBe(false);
  expect(NB.pad(12)).toBe(false);
});
test('another rider is carried on to now and refuses nonsense', () => {
  const r = new mp.Rider(2, 'a');
  expect(r.hear([100, 5, 50, 0, 0, 1], 100, 1000)).toBe(true);
  r.tick(1000);
  expect(r.s).toBeCloseTo(105);
  for (let t = 1016; t <= 1200; t += 16) r.tick(t);
  expect(r.s).toBeCloseTo(100 + 50 * 0.292, 0);
  for (const x of [
    null,
    'x',
    [1],
    [NaN, 0, 0, 0, 0, 1],
    [1e9, 0, 0, 0, 0, 1],
    [1, 0, 999, 0, 0, 1],
    [1, 0, '5', 0, 0, 1],
    [1, 0, 5, 0, 0, 99],
  ])
    expect(r.hear(x, 0, 1200)).toBe(false);
  expect(r.hear([90, 5, 50, 0, 0, 1], 900, 1200)).toBe(false);
  r.tick(9000);
  expect(r.on).toBe(false);
});
test('slipstream only close behind', () => {
  const me = { s: 0, u: 5, v: 50 },
    at = (s: number, u = 5, v = 50) => mp.draft(me, [{ on: true, s, u, v }]);
  expect(at(8)).toBeGreaterThan(1);
  expect(at(25)).toBeLessThan(at(8));
  for (const x of [at(40), at(-8), at(1), at(8, 8), at(8, 5, 5)]) expect(x).toBe(0);
});
test('names and numbers for people', () => {
  expect(mp.clean(' \u202eab\u0000c '.padEnd(60, 'x')).length).toBeLessThanOrEqual(16);
  expect(mp.clean('\u202e')).toBe('Rider');
  expect(mp.clock(59999)).toBe('1:00.00');
  expect(mp.clock(83450)).toBe('1:23.45');
  expect(mp.gap(3)).toBe('beside you');
  expect(mp.gap(-1500)).toBe('−1.5 km');
  expect(mp.gap(122)).toBe('+120 m');
});
test('the hello between two PCs is readable only with the code', () => {
  const c = S.newCode(),
    k = S.keyOf(c);
  expect(S.readCode(c.toLowerCase().slice(0, 4) + '-' + c.slice(4))).toBe(c);
  for (const x of ['', 'ABC', 'ABCDEFG0', 'ABCDEFGHJ', null]) expect(S.readCode(x)).toBeNull();
  const m = S.seal(k, { sdp: 'secret' });
  expect(S.unseal(k, m)).toEqual({ sdp: 'secret' });
  expect(S.unseal(S.keyOf('AAAABBBB'), m)).toBeNull();
  expect(S.unseal(k, 'zz')).toBeNull();
  expect(S.topicOf(k).length).toBe(20);
  expect(S.topicOf(k)).not.toContain(c);
});
test('the sound comes back after the bike is moved', () => {
  const p = PATCHES.map((x: any) => JSON.stringify(x)).find(x => x.includes('warp:')) as string;
  const w = p.slice(p.indexOf('warp:'));
  // the short names change with every version of the game, so only their places count
  const off = w.search(/\{[\w$]+\(\),Object\.assign\(X/),
    on = w.search(/[\w$]+\.do\(`open`,1/);
  expect(off).toBeGreaterThan(0);
  expect(on).toBeGreaterThan(off);
});
test('a computer rider overtakes, never drives through a car and keeps to the bends', () => {
  for (const lv of Object.values(mp.LEVEL) as any[])
    for (let seed = 0; seed < 12; seed++) {
      const cars = Array.from({ length: 40 }, (_, i) => ({
          on: true,
          s: 150 + i * (45 + seed * 5),
          u: 1.875 + 3.75 * ((i * 7 + seed) % 2),
          v: 30 - (i % 2) * 5,
          vu: 0,
          hl: i % 5 ? 2.3 : 8,
          hw: i % 5 ? 0.92 : 1.25,
        })),
        b = new mp.Bot(2, 'a', 'harz');
      b.put(0, 5.6, 0);
      let hits = 0,
        top = 0;
      for (let i = 0; i < 120 * 40; i++) {
        b.step(1 / 120, lv.top, lv, cars, [], { lanes: () => 2, bend: () => 0 });
        for (const c of cars) {
          c.s += c.v / 120;
          if (Math.abs(c.s - b.s) < c.hl + 1 && Math.abs(c.u - b.u) < c.hw + 0.3) hits++;
        }
        top = Math.max(top, b.v);
        expect(b.u).toBeGreaterThan(0.5);
        expect(b.u).toBeLessThan(7);
      }
      expect(hits).toBe(0);
      expect(b.s).toBeGreaterThan(40 * 29);
      expect(top).toBeGreaterThan(40);
    }
  const b = new mp.Bot(2, 'a', 'harz');
  b.put(0, 1.9, 60);
  for (let i = 0; i < 600; i++) b.step(1 / 120, 70, mp.LEVEL.Normal, [], [], { lanes: () => 2, bend: () => 0.004 });
  expect(b.v).toBeLessThan(48);
});
test('computer riders keep off each other and do not finish as one block', () => {
  const spread: number[] = [];
  for (let run = 0; run < 12; run++) {
    const cars = Array.from({ length: 50 }, (_, i) => ({
        on: true,
        s: 200 + i * 60,
        u: 1.875 + 3.75 * ((i * 7 + run) % 2),
        v: 27,
        vu: 0,
        hl: 2.3,
        hw: 0.92,
      })),
      l = [2, 3, 4].map((id, i) => {
        const b = new mp.Bot(id, 'a', 'harz');
        b.put(0, 3 + i * 1.6, 0);
        return b;
      }),
      end: number[] = [];
    let hits = 0,
      touch = 0;
    for (let i = 0; i < 120 * 90 && end.filter(x => x).length < 3; i++) {
      l.forEach((b, j) => {
        b.step(
          1 / 120,
          63 * b.skill,
          mp.LEVEL.Normal,
          cars,
          l.filter(x => x !== b),
          { lanes: (s: number) => (s < 900 ? 3 : 2), bend: () => 0 },
        );
        if (b.s > 3000) end[j] ||= i / 120;
        for (const c of cars) if (Math.abs(c.s - b.s) < c.hl + 1 && Math.abs(c.u - b.u) < c.hw + 0.3) hits++;
        for (const o of l) if (o !== b && Math.abs(o.s - b.s) < 1.9 && Math.abs(o.u - b.u) < 0.6) touch++;
      });
      for (const c of cars) c.s += c.v / 120;
    }
    if (process.env.SHOW) console.log(run, hits, touch, end.map(x => x.toFixed(2)).join(' '));
    expect(hits).toBe(0);
    expect(touch).toBe(0);
    spread.push(Math.max(...end) - Math.min(...end));
  }
  expect(spread.sort((a, b) => a - b)[6]).toBeGreaterThan(0.35); // the usual ride, seconds between first and last
});

test("Spotify: the helper's lines become news, anything else is dropped", () => {
  const { news } = require('../mod/spotify.cjs'),
    s = { song: null, cover: '' };
  expect(news('nonsense', s)).toBe(null);
  expect(news('{"art":"/9j/AAAA"}', s)).toBe(null);
  expect(
    news('{"title":"A","artist":"B","paused":false,"pos":3,"dur":9,"shuffle":true,"repeat":"one","canShuffle":true}', s),
  ).toEqual({
    title: 'A',
    artist: 'B',
    paused: false,
    pos: 3,
    dur: 9,
    shuffle: true,
    repeat: 'one',
    off: ['repeat'],
    cover: 'data:image/jpeg;base64,/9j/AAAA',
  });
  expect(news('{"art":"<script>"}', s).cover).toBe('');
  expect(news('{"none":true}', s)).toEqual({ none: true, title: '' });
});
test('Look for updates and Camera look are two switches', () => {
  const l = PATCHES.filter((p: any) => /Look for updates gets/.test(p.why));
  expect(l.length).toBe(3);
  for (const p of l) {
    expect(p.find).toContain('`look`');
    expect(p.put).toContain('`nbUpd`');
    expect(p.put).not.toContain('`look`');
  }
});
test('the update button compares versions as numbers and takes nothing but versions', () => {
  const { newer } = require('../mod/update.cjs');
  expect(newer('2.10.0', '2.9.9')).toBe(true);
  expect(newer('2.6.0', '2.6.0')).toBe(false);
  expect(newer('2.5.9', '2.6.0')).toBe(false);
  for (const x of ['', '3', '3.0', 'v3.0.0', '3.0.0;x', null, undefined]) expect(newer(x, '2.6.0')).toBe(false);
});
test("the update runs the installer of the mod's own page and nothing else", async () => {
  const s = await Bun.file(import.meta.dir + '/../mod/update.cjs').text();
  expect(s.match(/https?:\/\/[^\s'`]+/g)).toEqual(['https://raw.githubusercontent.com/Johotherealsudo/better-nachtbahn/main']);
});
test('the mod says which game version it needs', async () => {
  const p = await Bun.file(import.meta.dir + '/../mod/package.json').json();
  expect(p.nachtbahn).toMatch(/^\d+\.\d+\.\d+$/);
});
test("hidden speed: one choice, older settings carried over, the bend is the picture's", () => {
  const rd = NB.rd,
    from = (g: any) => {
      NB.G = g;
      return rd.veil();
    };
  expect([
    from({ veil: 'off', nbVeil: '' }),
    from({ veil: 'off', nbRdDash: false }),
    from({ veil: 'blur', nbRdDash: false }),
    from({ veil: 'pixel' }),
    from({ veil: 'blur', nbVeil: 'off' }),
  ]).toEqual(['cam', 'off', 'blur', 'pixel', 'off']);
  NB.G = { nbRide: false, nbVeil: 'blur' };
  rd.tick(1);
  expect(rd.veiled()).toBe(true);
  expect(rd.bend(0.7, 16 / 9)).toBeCloseTo(1);
  NB.G.nbVeil = 'cam';
  expect(rd.veiled()).toBe(false);
  expect(
    rd
      .veilRow()
      .o()
      .map((x: any) => x[0]),
  ).toEqual(['cam', 'off', 'blur', 'pixel']);
  NB.G = { nbRide: true, nbRdLens: 2 };
  rd.tick(1);
  expect(rd.bend(1.31640625, 16 / 9)).toBeCloseTo(1, 2);
  expect(rd.bend(0, 16 / 9)).toBeLessThan(0.8);
  NB.G = { nbRide: false };
  rd.tick(1);
  NB.G = {};
});
test('a new sky makes the light on cars again, and nothing keeps the pink of the first one', () => {
  const { PATCHES } = require('../mod/patches.cjs'),
    put = (s: string) => PATCHES.find((p: any) => p.find.includes(s)).put;
  const light = PATCHES.find((p: any) => /new [\w$]+\(e\)\.fromScene/.test(p.find)).put;
  expect(light).toContain('NB.skyLight=');
  expect(light).toContain('_allocateTarget=()=>nbT');
  expect(light.startsWith('return')).toBe(false);
  expect(light).toContain('return nbT.texture');
  expect(put('#define WRM 1.')).toContain('nbO<.5?min(c,m)');
  for (const s of ['vec3(2.3,1.9,1.5)', 'vec3 up=min(']) expect(put(s)).toContain('nbCap(');
  const sky = require('fs').readFileSync(import.meta.dir + '/../mod/sky.js', 'utf8');
  expect(sky).toContain('NB.skyLight?.()');
  expect(sky).toContain('own0 ? [1, 1, 1]');
});
// the rule of the game's Discord: nothing compiled, nothing scrambled
test('every file of the mod is readable text', () => {
  const fs = require('fs'),
    dir = import.meta.dir + '/../mod/';
  for (const f of fs.readdirSync(dir).filter((f: string) => !f.startsWith('.'))) {
    expect(f).toMatch(/\.(js|cjs|json|ps1|txt)$/);
    const bytes = fs.readFileSync(dir + f);
    expect([f, bytes.includes(0)]).toEqual([f, false]);
    if (/js$/.test(f) && f != 'patches.cjs') {
      const lines = bytes.toString('utf8').split('\n');
      expect([f, lines.filter((l: string) => l.length > 240 && !/['"`]|\/\//.test(l)).length]).toEqual([f, 0]);
    }
  }
});

test('a mod that does not fit still offers its update', async () => {
  const misfit = require('../mod/misfit.cjs');
  const run = async (states: any[], clicks: number[], go = 'loading', first = 'idle') => {
    const said: string[] = [];
    let went = 0;
    const up = { get: () => ({ state: first }), look: async () => states.shift(), go: async () => (went++, { state: go }) },
      dialog = { showMessageBox: async (w: any, x: any) => (expect(w).toBe('window'), said.push(x.message), { response: clicks.shift() ?? x.cancelId }) };
    return [await misfit({ dialog, up, game: '1.7.0', why: 'x', host: async () => 'window' }), went, said];
  };
  const fits = { state: 'found', next: '3.0.0', needs: '1.7.0' };
  expect((await run([fits], [0])).slice(0, 2)).toEqual(['updating', 1]);
  expect((await run([], [1])).slice(0, 2)).toEqual(['without', 0]);
  // newer, but made for the game before: it would not fit either, so nothing is installed
  expect((await run([{ ...fits, needs: '1.6.1' }], [0, 0])).slice(0, 2)).toEqual(['none yet', 0]);
  expect((await run([{ state: 'none' }], [0, 0])).slice(0, 2)).toEqual(['none yet', 0]);
  expect((await run([{ state: 'game', needs: '1.8.0' }], [0, 0])).slice(0, 2)).toEqual(['game first', 0]);
  const again = await run([{ state: 'failed' }, fits], [0, 0]);
  expect(again.slice(0, 2)).toEqual(['updating', 1]);
  expect((again[2] as string[])[1]).toBe('No answer from GitHub.');
  expect((await run([fits], [0, 1], 'broken')).slice(0, 2)).toEqual(['without', 1]);
  expect(((await run([], [1], 'loading', 'broken'))[2] as string[])[0]).toContain('could not be updated');
});
test('clothing: outfits travel as nine safe digits and dress only jacket, gloves and trousers', () => {
  const W = NB.wear,
    was = NB.G;
  NB.G = { nbFit: 'original' };
  expect(W.code()).toBe('');
  NB.G = { nbFit: 'racing' };
  expect(W.code()).toMatch(/^[0-9a-f]{9}$/);
  NB.G = { nbFit: 'own', nbWJ: 'own', nbWJH: '#00ff00', nbWG: 'white', nbWT: 'nonsense' };
  expect(W.code().slice(0, 3)).toBe('0f0');
  NB.G = { nbFit: 'own', nbWJ: 'own', nbWJH: 'url(x)' };
  expect(W.worn().nbWJ).toEqual([0.08, 0.0815, 0.086]);
  for (const bad of [undefined, 5, '', 'c11', 'zzzzzzzzz', '0123456789', {}]) expect(W.check(bad)).toBe('');
  // bike, back, helmet, visor, arms, gloves, legs, boots
  const part = [[0.5, 0.5, 0.5], [0.015, 0.0154, 0.0165], [0.016, 0.019, 0.025], [0.0035, 0.0038, 0.0045], [0.015, 0.0154, 0.0165], [0.013, 0.0132, 0.0138], [0.015, 0.0154, 0.0165], [0.013, 0.0132, 0.0138]],
    array = new Float32Array(part.flatMap(p => [...p, ...p])),
    before = [...array],
    g: any = { attributes: { color: { array, count: 16 } }, userData: {} };
  W.body(g, 'f000f000f');
  const red = i => array[i * 6] > 0.9 && array[i * 6 + 1] == 0;
  expect([0, 1, 2, 3, 4, 5, 6, 7].filter(red)).toEqual([1, 4]);
  expect([array[5 * 6 + 1], array[6 * 6 + 2]]).toEqual([1, 1]);
  for (const i of [0, 2, 3, 7]) expect(array[i * 6]).toBe(before[i * 6]);
  W.body(g, '');
  expect([...array]).toEqual(before);
  NB.G = was;
});
