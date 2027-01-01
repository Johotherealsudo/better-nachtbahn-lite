// Made from the big mod's file of the same name with tools/share-lyrics.ts. Change it there.
// Lyrics on the road: the words of the song stand as glowing letters over the road, in time with the music. New words are bright, older ones take
// their colour, and when a line is over its letters burst and the bike rides through them. Drawn after the motion blur, so they stay readable.
export function lyrics(NB) {
  // fx: 0 plain gradient, 1 chrome, 2 fire, 3 rainbow, 4 sunset stripes, 5 broken screen
  const PLAIN = 'Bahnschrift,"DIN Alternate","Segoe UI",sans-serif',
    HEAVY = 'Impact,Haettenschweiler,"Anton","Arial Black",sans-serif';
  const LOOK = {
    gothic: { name: 'Gothic', font: 'NBGothic', top: [1, 0.05, 0.1], low: [0.1, 0.16, 1], edge: [0.9, 0.86, 1], fresh: [1, 0.93, 0.8] },
    chrome: { name: 'Chrome', font: 'NBGothic', fx: 1, top: [0.9, 0.95, 1], low: [0.3, 0.32, 0.4], edge: [0.02, 0.02, 0.03], fresh: [1, 1, 1] },
    neon: { name: 'Neon', font: PLAIN, weight: '700 ', top: [0.05, 0.85, 1], low: [1, 0.08, 0.75], edge: [0.8, 0.9, 1], fresh: [1, 1, 1] },
    fire: { name: 'Fire', font: HEAVY, fx: 2, top: [1, 0.12, 0.01], low: [1, 0.75, 0.12], edge: [0.16, 0.01, 0], fresh: [1, 0.95, 0.7] },
    ice: { name: 'Ice', font: HEAVY, top: [0.75, 0.95, 1], low: [0.04, 0.3, 0.85], edge: [0.95, 1, 1], fresh: [1, 1, 1] },
    gold: { name: 'Gold', font: 'Georgia,"Times New Roman",serif', weight: '700 ', fx: 1, top: [1, 0.75, 0.25], low: [0.5, 0.24, 0.03], edge: [0.1, 0.04, 0], fresh: [1, 0.95, 0.75] },
    sunset: { name: 'Sunset', font: HEAVY, fx: 4, top: [1, 0.75, 0.1], low: [0.9, 0.05, 0.6], edge: [0.12, 0, 0.16], fresh: [1, 0.95, 0.85] },
    rainbow: { name: 'Rainbow', font: '"Arial Black",Arial,sans-serif', weight: '900 ', fx: 3, top: [1, 1, 1], low: [1, 1, 1], edge: [1, 1, 1], fresh: [1, 1, 1] },
    glitch: { name: 'Glitch', font: 'Consolas,"Liberation Mono",monospace', weight: '700 ', fx: 5, top: [0.95, 0.95, 0.95], low: [0.75, 0.8, 0.85], edge: [0.02, 0.02, 0.03], fresh: [1, 1, 1] },
    toxic: { name: 'Toxic', font: 'Consolas,"Liberation Mono",monospace', weight: '700 ', top: [0.55, 1, 0.05], low: [0.02, 0.4, 0.05], edge: [0.01, 0.05, 0.01], fresh: [0.9, 1, 0.75] },
    hand: { name: 'Handwriting', font: '"Segoe Print","Ink Free","Comic Sans MS",cursive', weight: '700 ', small: true, top: [1, 0.55, 0.65], low: [0.95, 0.25, 0.45], edge: [0.15, 0.02, 0.06], fresh: [1, 1, 1] },
    white: { name: 'White', font: PLAIN, weight: '700 ', top: [0.02, 0.02, 0.024], low: [0.006, 0.006, 0.008], edge: [1, 1, 1], fresh: [1, 1, 1] },
    cover: { name: 'From the cover', font: PLAIN, weight: '700 ', cover: true, top: [1, 0.4, 0.1], low: [0.4, 0.1, 0.02], edge: [1, 1, 1], fresh: [1, 1, 1] },
  };
  const MOVE = { fold: 'Fold and burst', slam: 'Drop and crash', wave: 'Wave and blow away', type: 'Typewriter' },
    MOVES = Object.keys(MOVE),
    PLACE = { two: 'Two columns', mid: 'Middle, large', side: 'Beside the road' };
  const has = (o, k, other) => (Object.hasOwn(o, k) ? k : other);
  // ---- text and times ----
  // "[01:02.50] words" becomes {t, text}; times inside a line, where there are any, stay with their words
  const clock = (m, s) => +m * 60 + +s;
  function parse(text) {
    const out = [];
    for (const l of String(text || '').split('\n')) {
      const heads = [...l.matchAll(/\[(\d{1,3}):(\d{1,2}(?:\.\d{1,3})?)\]/g)];
      if (!heads.length) continue;
      const rest = l.replace(/\[[^\]]*\]/g, ' '),
        marks = heads.length == 1 ? [...rest.matchAll(/<(\d{1,3}):(\d{1,2}(?:\.\d{1,3})?)>\s*([^<]*)/g)].map(m => ({ t: clock(m[1], m[2]), w: m[3].trim() })) : [];
      // every word with its own time; a last mark without a word is the end of the line
      const words = marks.flatMap(x => x.w.split(/\s+/).filter(Boolean).map(w => ({ t: x.t, w }))),
        end = marks.length && !marks.at(-1).w ? marks.at(-1).t : 0;
      const clean = rest
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 160);
      const exact = words.length && words.map(x => x.w).join(' ') == clean;
      for (const h of heads) out.push({ t: clock(h[1], h[2]), text: clean, ...(exact && { words, ...(end && { end }) }) });
    }
    return out.sort((a, b) => a.t - b.t);
  }
  // how long a word is sung, counted in vowels: "again" has two, "strengths" one
  const beats = w => (w.match(/[aeiouyäöüáàâéèêëíìîïóòôúùûãõåæøœаеёиоуыэюя]+/gi) || [w.slice(0, 2)]).length + 0.35;
  // each line in up to six short pieces with the moment they are sung. With times for every word these count. Without them the line's time is
  // shared out by syllables, as fast as this song is sung on the whole, so a pause after a line stays a pause.
  function pieces(lines) {
    const out = [],
      sung = lines.map(l => ({ ...l, w: l.text.replace(/[♪♫]/g, '').split(' ').filter(Boolean) })),
      gap = n => Math.max(0.3, (lines[n + 1]?.t ?? lines[n].t + 6) - lines[n].t);
    const pace = sung
      .map((l, n) => (l.w.length > 1 ? gap(n) / l.w.reduce((a, w) => a + beats(w), 0) : 0))
      .filter(Boolean)
      .sort((a, b) => a - b);
    const each = Math.min(0.3, Math.max(0.1, (pace[Math.floor(pace.length * 0.4)] || 0.22) * 0.92));
    sung.forEach((l, n) => {
      const words = l.w;
      if (!words.length) return;
      const all = words.reduce((a, w) => a + beats(w), 0),
        long = Math.min(gap(n) * 0.94, all * each),
        exact = l.words?.length == words.length;
      let at = 0;
      const t = words.map((w, i) => {
        const x = exact ? l.words[i].t : l.t + (long * at) / all;
        at += beats(w);
        return x;
      });
      // a new piece begins when the old one is long enough, or after a breath
      const split = (most, breath) => {
        const groups = [];
        words.forEach((w, i) => {
          const g = groups.at(-1);
          if (g && g.size + w.length < most && t[i] - t[i - 1] < breath) {
            g.words.push({ w, t: t[i] });
            g.size += w.length + 1;
          } else groups.push({ words: [{ w, t: t[i] }], size: w.length });
        });
        return groups;
      };
      let groups = split(10, 0.7);
      for (let most = 10; groups.length > 6; most += 3) groups = split(most, 99);
      const next = l.t + gap(n),
        over = exact ? Math.max(t.at(-1) + 0.4, l.end || 0) : l.t + long;
      groups.forEach((g, k) => out.push({ t: g.words[0].t, line: n, k, of: groups.length, text: g.words.map(x => x.w).join(' '), words: g.words, end: Math.min(Math.max(next, t.at(-1) + 0.3), over + 1.4) }));
    });
    return out;
  }
  // The times of a song changed while it plays: where to go on in the new list. What was shown a moment ago does not come again,
  // and a line that is now earlier than thought is not left out. old: the list until now, at: its next piece, p: the place in the song, early: as in tick
  function goOn(old, at, list, p, early) {
    const was = old[at - 1],
      whole = (l, n) => l.filter(x => x.line == n),
      say = l => l.map(x => x.text).join(' '),
      count = l => l.reduce((n, x) => n + x.words.length, 0);
    let from = -1;
    if (was && was.t > p - 10) {
      const line = whole(old, was.line),
        text = say(line),
        done = count(line.filter(x => x.k <= was.k)),
        same = list
          .filter(x => !x.k && Math.abs(x.t - line[0].t) < 6 && say(whole(list, x.line)) == text)
          .sort((a, b) => Math.abs(a.t - line[0].t) - Math.abs(b.t - line[0].t))[0];
      if (same) {
        from = list.indexOf(same);
        for (let n = 0; list[from]?.line == same.line && n < done; from++) n += list[from].words.length;
      }
    }
    const i = list.findIndex((x, n) => (from < 0 ? x.t > p + early : n >= from && x.t > p - 0.8));
    return i < 0 ? list.length : i;
  }
  // ---- the song now ----
  const lyr = (NB.lyr = { parse, pieces, goOn, state: 'off', exact: false, list: [], at: 0 });
  let key = '',
    blocks = [],
    last = -1,
    asked = 0,
    turned = 0; // the "Lyrics timing" of this song
  const on = () => (Object.hasOwn(LOOK, NB.G?.nbLyr) ? LOOK[NB.G.nbLyr] : null),
    stamp = () => performance.now() / 1000,
    id = s => ('nbLyrT:' + s.artist + ' - ' + s.title).slice(0, 120),
    pos = () => {
      const s = NB.now;
      return s ? s.pos + (s.paused ? 0 : Math.min(3, (performance.now() - (NB.nowAt || 0)) / 1000)) + (+NB.G.nbLyrT || 0) : 0;
    };
  lyr.pos = pos;
  lyr.blocks = () => blocks;
  lyr.again = () => (key = '');
  // better times for the song that plays: the pieces on the road stay, the next ones come by the new clock. {title, artist, state, text, ear}
  lyr.swap = x => {
    lyr.ear = x.ear || '';
    const s = NB.now;
    if (!key || !s || x.title != s.title || x.artist != s.artist) return;
    if (!x.text) {
      if (!lyr.list.length && x.state != 'asking') lyr.state = x.state;
      return;
    }
    const lines = parse(x.text);
    lyr.state = 'there';
    lyr.exact = lines.filter(l => l.words).length > lines.length / 2;
    const list = pieces(lines);
    lyr.at = goOn(lyr.list, lyr.at, list, pos(), EARLY);
    lyr.list = list;
  };
  async function song() {
    const s = NB.now,
      k = s && on() ? JSON.stringify([s.title, s.artist, Math.round(s.dur)]) : '';
    // the timing belongs to the song: it is kept for it and comes back with it
    if (k && k == key && NB.G.nbLyrT !== turned) NB.keep?.set(id(s), (turned = NB.G.nbLyrT));
    if (k == key && !(lyr.state == 'failed' && stamp() - asked > 30)) return;
    if (k && k != key) NB.setTiming?.((turned = NB.keep?.get(id(s)) || 0));
    key = k;
    blocks = [];
    lyr.list = [];
    lyr.exact = false;
    last = -1;
    asked = stamp();
    lyr.state = k ? 'asking' : 'off';
    if (!k || !(s.dur > 0)) return;
    const r = await Promise.resolve(NB.askWords?.(s)).catch(() => null);
    if (key != k) return;
    lyr.state = r?.text ? 'there' : r?.state || (r?.none ? 'none' : 'failed');
    if (!r?.text) return;
    const lines = parse(r.text);
    lyr.exact = lines.filter(l => l.words).length > lines.length / 2;
    lyr.list = pieces(lines);
  }
  lyr.note = () =>
    !NB.now
      ? ' Plays with SoundCloud and Spotify.'
      : {
          asking: ' Looking for the words of this song…',
          none: ' There are no timed words for this song.',
          remix: ' This is a remix: with "listen along" the words of the original are laid on it.',
          write: ' This song has no words online. The speech model writes them down: on SoundCloud they come after a few seconds, with Spotify the next time it plays.',
          learn: ' The words of this song have no times. With "listen along" they are found while it plays.',
          failed: ' No answer from lrclib.net, it is tried again.',
          there: lyr.exact ? ' This song has a time for every word.' : ' This song has a time for every line, the words in between are estimated.',
        }[lyr.state] || '';
  // ---- the letters ----
  const CW = 96,
    CH = 128,
    COLS = 21,
    ROWS = 16,
    MAX = 260,
    DEEP = 24, // layers of one letter: fewer show as steps when it flies past the eye
    BLOCKS = 16,
    canvas = typeof document == 'undefined' ? null : document.createElement('canvas');
  let glyphs = new Map(),
    look = '',
    pen = null,
    inked = false,
    font = null;
  if (canvas) {
    canvas.width = CW * COLS;
    canvas.height = CH * ROWS;
  }
  function glyph(c) {
    let g = glyphs.get(c);
    if (g) return g;
    const n = glyphs.size;
    if (n >= COLS * ROWS) return null;
    const x = (n % COLS) * CW,
      y = Math.floor(n / COLS) * CH;
    const w = pen.measureText(c).width,
      f = Math.min(1, (CW - 16) / w);
    pen.save();
    pen.beginPath();
    pen.rect(x, y, CW, CH);
    pen.clip();
    pen.translate(x + CW / 2, y + CH * 0.8);
    pen.scale(f, 1);
    // green: the letter with its edge, red: the letter alone
    pen.strokeStyle = pen.fillStyle = '#0f0';
    pen.lineWidth = 9;
    pen.strokeText(c, 0, 0);
    pen.fillText(c, 0, 0);
    pen.fillStyle = '#ff0';
    pen.fillText(c, 0, 0);
    pen.restore();
    g = { u: x / canvas.width, v: y / canvas.height, w: Math.min(w, CW - 16) / CH };
    glyphs.set(c, g);
    inked = true;
    return g;
  }
  function type(style) {
    pen = canvas.getContext('2d');
    pen.globalCompositeOperation = 'source-over';
    pen.fillStyle = '#000';
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.globalCompositeOperation = 'lighten';
    pen.font = `${style.weight || ''}${Math.round(CH * 0.74)}px ${style.font}`;
    pen.textAlign = 'center';
    pen.lineJoin = 'round';
    glyphs = new Map();
    inked = true;
  }
  const AHEAD = 34, // metres
    EARLY = 0.12; // a letter needs this long to be readable, so it starts that much before it is sung
  function spawn(p, now) {
    const letters = [],
      style = on(),
      place = has(PLACE, NB.G.nbLyrP, 'two'),
      size = Math.min(1.5, Math.max(0.5, +NB.G.nbLyrS || 1));
    let x = 0;
    p.words.forEach(({ w, t }, n) => {
      if (n) x += 0.3;
      [...(style.small ? w : w.toUpperCase())].forEach((c, j) => {
        const g = glyph(c);
        if (!g) return (look = ''); // full: written anew with the next piece
        letters.push({ g, x: x + g.w / 2, late: t - p.t + Math.min(0.12, j * 0.014) });
        x += g.w + 0.045;
      });
    });
    if (!letters.length) return;
    const mid = place == 'mid',
      far = place == 'side' ? 4.5 : 2,
      high = (mid ? 7.4 : 4.7) * size,
      side = mid ? 0 : p.k % 2 ? 1 : -1,
      scale = high * Math.min(1, ((mid ? 24 : 16) * size) / (x * high)),
      rows = Math.ceil(p.of / 2),
      row = Math.floor(p.k / 2);
    blocks.push({
      line: p.line,
      end: p.end,
      letters,
      scale,
      wide: x * scale,
      side,
      far,
      mid,
      move: MOVES.indexOf(has(MOVE, NB.G.nbLyrM, 'fold')),
      y: mid ? 5 : 3.6 + (rows - 1 - row) * 4.1 * size,
      born: stamp() - Math.max(0, now + EARLY - p.t),
      old: 0,
      die: 0,
      seed: Math.random() * 90,
    });
    if (blocks.length > BLOCKS) blocks.shift();
    laid = false;
  }
  const burst = b => {
    if (!b.die) {
      b.die = stamp();
      b.s = null; // the place on the road is held from the next picture on
    }
  };
  // once per picture: which pieces are due
  function tick() {
    const p = pos(),
      now = stamp();
    if (last < 0 || p < last - 0.6 || p > last + 1.5) {
      for (const b of blocks) burst(b);
      lyr.at = lyr.list.findIndex(x => x.t > p - 0.3);
      if (lyr.at < 0) lyr.at = lyr.list.length;
    }
    last = p;
    for (let x; (x = lyr.list[lyr.at]) && x.t <= p + EARLY; lyr.at++) {
      for (const b of blocks) {
        if (b.mid && b.line == x.line && !b.die) b.move = 3; // in the middle one piece simply makes room for the next
        if (b.line != x.line || b.mid) burst(b);
        else b.old ||= now;
      }
      spawn(x, p);
    }
    if (!NB.now?.paused) for (const b of blocks) if (p > b.end) burst(b);
    const n = blocks.length;
    blocks = blocks.filter(b => !b.die || now - b.die < 2.2);
    if (blocks.length != n) laid = false;
  }
  let eye = null,
    shown = false,
    laid = false; // the letters of all pieces lie in the buffers
  // o: the eye in the world, me: the bike on its road
  let hears = false;
  lyr.frame = (o, me, hidden) => {
    song();
    const ear = !!on() && NB.G.nbLyrE == 'on';
    if (ear != hears) NB.ear?.((hears = ear));
    shown = !!(!hidden && on() && NB.riding() && lyr.list.length && NB.now);
    if (!shown) {
      if (!NB.riding()) {
        blocks = [];
        last = -1;
      }
      return;
    }
    eye = { x: o.x, y: o.y, z: o.z, s: me.s, u: me.u };
  };
  const VERT = `attribute vec4 at,uvs;attribute vec3 who;uniform mat4 P,V;uniform vec4 B[${BLOCKS}],D[${BLOCKS}],E[${BLOCKS}];uniform float now;varying vec2 v;varying vec4 k;varying vec2 y;
float h(float n){return fract(sin(n)*43758.5453);}
mat3 turn(vec3 a,float t){float c=cos(t),s=sin(t);vec3 q=a*(1.-c);return mat3(q.x*a.x+c,q.x*a.y+s*a.z,q.x*a.z-s*a.y,q.y*a.x-s*a.z,q.y*a.y+c,q.y*a.z+s*a.x,q.z*a.x+s*a.y,q.z*a.y-s*a.x,q.z*a.z+c);}
void main(){int i=int(who.x+.5);vec4 b=B[i],d=D[i],e=E[i];float size=d.x,born=now-d.y-at.w,gone=d.w>0.?now-d.w:0.,seed=who.y*7.3+e.z,m=e.x;
  float in_=clamp(born/(m>2.5?.03:.2),0.,1.);in_=1.-pow(1.-in_,3.);
  vec3 p=vec3(position.xy*vec2(at.z,1.),(position.z-11.5)*.0105),r=vec3(h(seed),h(seed+3.1),h(seed+8.7))*2.-1.;
  // 0: every letter unfolds from the edge below, 1: it drops from the sky, 2: it swings in, 3: it is typed
  if(m<.5){float a=(1.-in_)*1.9;p.y+=.5;p.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.yz;p.y-=.5;p*=mix(.55,1.,in_);}
  else if(m<1.5){float s=exp(-max(born-.2,0.)*9.)*sin(max(born-.2,0.)*30.)*.16;p.xy*=vec2(1.+s,1.-s);p*=mix(1.7,1.,in_);}
  else if(m<2.5){p=turn(vec3(0.,1.,0.),(1.-in_)*2.2)*p;}
  if(gone>0.&&m<2.5){vec3 q=normalize(vec3(r.xy*.42,r.z<0.?-1.:1.));p=turn(m<1.5&&m>.5?normalize(vec3(r.z<0.?-1.:1.,r.xy*.4)):q,gone*(2.5+4.*h(seed+5.))*(m>1.5?.5:1.))*p;}
  p.xy+=at.xy;if(m>.5&&m<1.5)p.y+=(1.-in_)*2.2;
  if(m>1.5&&m<2.5)p.y+=sin(now*3.2-at.x*1.6)*.09*in_;
  p*=size;
  if(gone>0.){float g=1.-exp(-gone*1.6),ground=.15*size-b.y+e.y; // the whole letter stops at the road, not each of its points, or it would be pressed flat
    if(m<.5){p+=vec3(r.x*9.+sign(e.w)*2.,0.,r.z*7.)*g;p.y+=max((r.y*4.+2.5)*g-1.6*gone*gone,ground);}
    else if(m<1.5){p.xz+=r.xz*vec2(3.,5.)*g;p.y+=max((1.+r.y)*2.*gone-13.*gone*gone,ground+.2*size*abs(sin(gone*9.+seed))*exp(-gone*3.));}
    else if(m<2.5){float f=max(0.,gone-.05*who.y);p+=vec3((e.w>0.?-1.:1.)*(14.*f*f+3.*f),2.5*f+sin(f*7.+seed)*.8,r.z*3.*f);}}
  vec3 right=vec3(cos(b.w),0.,sin(b.w)),fwd=vec3(sin(b.w),0.,-cos(b.w));float t=e.w;vec3 rr=right*cos(t)+fwd*sin(t),ff=fwd*cos(t)-right*sin(t);
  vec3 w=b.xyz+rr*p.x+vec3(0.,p.y,0.)+ff*p.z;gl_Position=P*V*vec4(w,1.);
  float out_=m>2.5?1.-smoothstep(0.,.18,gone):1.-smoothstep(1.1,2.1,gone);
  v=uvs.xy+(position.xy*vec2(1.,-1.)+.5)*uvs.zw;y=vec2(at.x+position.x*at.z,position.y+.5);k=vec4(clamp(born/.05,0.,1.)*out_,d.z>0.?smoothstep(0.,.3,now-d.z):0.,position.z,in_);}`;
  const FRAG = `precision highp float;uniform sampler2D t,tD;uniform vec2 res,far;uniform vec3 top,low,edge,fresh;uniform float gain,day,now,fx;varying vec2 v;varying vec4 k;varying vec2 y;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
vec3 face(){float s=smoothstep(.28,.8,y.y);vec3 c=mix(low,top,s);
  // chrome: a sky above a dark horizon, and a glint that wanders along
  if(fx>.5&&fx<1.5){c=y.y>.53?mix(top*1.05,top*vec3(.2,.26,.42),smoothstep(.53,.95,y.y)):mix(low*.12,mix(low,top,.65),smoothstep(.53,.22,y.y));c+=top*1.2*smoothstep(.16,0.,abs(fract((y.x+y.y*.4)*.16-now*.3)-.5)*3.);}
  else if(fx>1.5&&fx<2.5){float f=n(vec2(y.x*5.,y.y*4.-now*3.2))*.65+n(vec2(y.x*11.,y.y*9.-now*5.5))*.35,q=clamp(1.25-y.y*1.15+(f-.5)*1.1,0.,1.);
  c=mix(vec3(.25,.01,0.),top,smoothstep(.05,.4,q));
  c=mix(c,low,smoothstep(.4,.75,q));
  c+=vec3(.5,.45,.3)*smoothstep(.8,1.,q);}
  else if(fx>2.5&&fx<3.5)c=pow(clamp(abs(fract(y.x*.13-now*.22+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.),vec3(1.6))+.02;
  else if(fx>3.5&&fx<4.5){float q=fract(y.y*11.);if(y.y<.6&&q<(.62-y.y)*1.15)c=edge;}
  return c;}
void main(){vec2 o=vec2(0.);
  if(fx>4.5){float b=floor(now*9.);if(h(vec2(b,1.))>.72)o.x=(h(vec2(floor(y.y*9.),b))-.5)*.012;}
  vec2 c=texture2D(t,v+o).rg;float l=0.,q=0.;if(fx>4.5){l=texture2D(t,v+o+vec2(.0022,0.)).r;q=texture2D(t,v+o-vec2(.0022,0.)).r;c.g=max(c.g,max(l,q));}
  float a=smoothstep(.35,.6,c.g);if(a*k.x<.01)discard;
  // only the own bike, nearer than 1.5 m, covers the words. Trees, bridges and lorries are smeared by their speed and would cut letters off with hard edges
  float d=textureLod(tD,gl_FragCoord.xy/res,0.).r;if(gl_FragCoord.z>d&&far.y/(d*2.-1.+far.x)<1.5)discard;
  float f=smoothstep(.35,.65,c.r);vec3 own=face(),rim=edge;if(fx>4.5)rim=mix(rim,vec3(1.,.02,.15),smoothstep(.35,.65,l)),rim=mix(rim,vec3(0.,.8,1.),smoothstep(.35,.65,q)*(1.-smoothstep(.35,.65,l)));
  vec3 front=mix(mix(rim,own,f),mix(mix(fresh*.8,vec3(.012),day),fresh,f),1.-k.y);
  // the sides are the darker colour of the face
  vec3 col=k.z>.5?mix(own,fresh*.55,1.-k.y)*mix(.42,.16,k.z/${DEEP}.):front*(1.+1.4*(1.-k.w));gl_FragColor=vec4(col*gain,a*k.x);}`;
  let R = null;
  function make(p, cam) {
    const proto = Object.getPrototypeOf(p.q.geometry.constructor),
      Attr = p.q.geometry.attributes.position.constructor,
      M = p.mBlur.constructor,
      Mat = cam.projectionMatrix.constructor,
      V2 = p.mBlur.uniforms.px.value.constructor,
      g = new proto(),
      n = MAX * DEEP * 4,
      val = value => ({ value });
    const corner = new Float32Array(n * 3),
      index = [];
    for (let i = 0; i < MAX; i++)
      for (let d = 0; d < DEEP; d++) {
        const q = (i * DEEP + d) * 4;
        [-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5].forEach((x, j) => (corner[(q + (j >> 1)) * 3 + (j & 1)] = x));
        for (let j = 0; j < 4; j++) corner[(q + j) * 3 + 2] = DEEP - 1 - d; // from the back to the front
        index.push(q, q + 1, q + 2, q, q + 2, q + 3);
      }
    g.setAttribute('position', new Attr(corner, 3));
    g.setAttribute('at', new Attr(new Float32Array(n * 4), 4));
    g.setAttribute('uvs', new Attr(new Float32Array(n * 4), 4));
    g.setAttribute('who', new Attr(new Float32Array(n * 3), 3));
    g.setIndex(index);
    const Tex = NB.Texture || NB.tex.constructor,
      tex = new Tex(canvas);
    tex.colorSpace = '';
    tex.flipY = false;
    tex.generateMipmaps = true;
    tex.minFilter = 1008; // three.js: LinearMipmapLinearFilter
    tex.anisotropy = 4;
    const flat = () => val(new Float32Array(BLOCKS * 4));
    const m = new M({
      uniforms: {
        P: val(new Mat()),
        V: val(new Mat()),
        B: flat(),
        D: flat(),
        E: flat(),
        now: val(0),
        t: val(tex),
        tD: val(null),
        res: val(new V2()),
        far: val(new V2()),
        top: val([0, 0, 0]),
        low: val([0, 0, 0]),
        edge: val([0, 0, 0]),
        fresh: val([0, 0, 0]),
        gain: val(1),
        day: val(0),
        fx: val(0),
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: 2,
    });
    const mesh = new p.q.constructor(g, m),
      scene = new p.sc.constructor();
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { p, g, m, tex, scene, start: stamp(), new: true };
  }
  // p: the game's picture pipeline, to: the picture after its motion blur, cam: its camera
  // at(s, u): a place of the road in the world
  lyr.draw = (p, to, cam, at_ = NB.mp.game.at) => {
    const style = on();
    if (!shown || !eye || !style || !(NB.Texture || NB.tex)) return;
    if (style.font == 'NBGothic' && !font) {
      const f = new FontFace('NBGothic', Uint8Array.from(atob(NB.gothic), c => c.charCodeAt(0)));
      font = f.load().then(
        x => (document.fonts.add(x), (look = ''), (font = 'there')),
        () => (font = 'there'),
      );
    }
    if (style.font == 'NBGothic' && font != 'there') return;
    if (look != NB.G.nbLyr) {
      type(style);
      blocks = [];
      look = NB.G.nbLyr;
    }
    tick();
    if (!blocks.length) return;
    if (R?.p != p) R = make(p, cam);
    const u = R.m.uniforms,
      { at, uvs, who } = R.g.attributes,
      now = stamp();
    // after a jump along the road (a new start, the replay) the place of old letters may be gone
    const near = blocks.filter(b => b.s == null || Math.abs(b.s - eye.s) < 250);
    if (near.length != blocks.length) {
      blocks = near;
      laid = false;
    }
    let n = 0;
    if (R.new) laid = R.new = false;
    blocks.forEach((b, i) => {
      // it glides ahead of the bike and comes a little closer; when it bursts it stays where it is, and the bike rides through
      const age = now - b.born,
        s = b.die ? (b.s ??= eye.s + b.d) : eye.s + (b.d = AHEAD + 12 * Math.exp(-age * 1.5)),
        mid = (b.at ??= eye.u) + (b.die ? 0 : (eye.u - b.at) * 0.02);
      b.at = mid;
      const at0 = mid * (b.mid ? 0.8 : 0.55) + b.side * (b.far + b.wide / 2),
        a = at_(s, at0),
        c = at_(s, at0 + 1);
      u.B.value.set([a.x - eye.x, a.y + b.y - eye.y, a.z - eye.z, Math.atan2(c.z - a.z, c.x - a.x)], i * 4);
      u.D.value.set([b.scale, b.born - R.start, b.old ? b.old - R.start : 0, b.die ? b.die - R.start : 0], i * 4);
      u.E.value.set([b.move, a.y - eye.y, b.seed, b.side * (b.far > 4 ? -0.5 : -0.16)], i * 4);
      if (laid) return;
      b.letters.forEach((l, j) => {
        if (n >= MAX) return;
        for (let q = n * DEEP * 4; q < (n + 1) * DEEP * 4; q++) {
          at.array.set([l.x - b.wide / b.scale / 2, 0.5, CW / CH, l.late], q * 4);
          uvs.array.set([l.g.u, l.g.v, 1 / COLS, 1 / ROWS], q * 4);
          who.array.set([i, j, 0], q * 3);
        }
        n++;
      });
    });
    if (!laid) {
      R.g.setDrawRange(0, n * DEEP * 6);
      at.needsUpdate = uvs.needsUpdate = who.needsUpdate = laid = true;
    }
    if (inked) R.tex.needsUpdate = true;
    inked = false;
    u.P.value.copy(cam.projectionMatrix);
    u.V.value.copy(cam.matrixWorldInverse);
    u.now.value = now - R.start;
    u.tD.value = p.main.depthTexture;
    u.res.value.set(p.ow, p.oh);
    u.far.value.set(cam.projectionMatrix.elements[10], cam.projectionMatrix.elements[14]);
    for (const k of ['top', 'low', 'edge', 'fresh']) u[k].value = style[k];
    const tint = style.cover && /^#[0-9a-f]{6}$/i.test(NB.tint?.() || '') && [1, 3, 5].map(i => (parseInt(NB.tint().slice(i, i + 2), 16) / 255) ** 2.2);
    if (tint) {
      u.top.value = tint.map(x => x * 0.9 + 0.08);
      u.low.value = tint.map(x => x * 0.3);
    }
    u.fx.value = style.fx || 0;
    const night = p.nt.value > 0;
    u.gain.value = lyr.glow[night ? 1 : 0];
    u.day.value = night ? 0 : 1; // a bright word needs a dark edge before a bright sky
    const r = p.r,
      clear = r.autoClear;
    r.autoClear = false;
    r.setRenderTarget(to);
    r.render(R.scene, cam);
    r.autoClear = clear;
  };
  lyr.glow = [2.6, 1.6]; // by day, by night
  Object.assign(lyr, { LOOK, MOVE, PLACE });
  const pick = o => Object.entries(o).map(([k, x]) => [k, x.name || x]),
    late = x => (x > 0 ? '+' : '') + (+x).toFixed(1) + ' s';
  lyr.rows = () => [
    {
      k: 'nbLyr',
      t: 'pick',
      n: 'Lyrics on the road',
      o: () => [['off', 'Off'], ...pick(LOOK)],
      d: e =>
        e == 'off'
          ? 'The words of your song stand over the road in time with the music. While it is on, title, artist and length of the song are sent to lrclib.net and, when it has no words, to lrcmux.dev, free services for lyrics. Some words come from the AMLL database on GitHub.'
          : 'The words come from lrclib.net or lrcmux.dev, which get title, artist and length of the song, and from the AMLL database on GitHub.' + lyr.note(),
    },
    {
      k: 'nbLyrE',
      t: 'pick',
      n: 'Lyrics, listen along',
      if: () => !!on(),
      o: () => [['off', 'Off'], ['on', 'On']],
      d: e =>
        e != 'on'
          ? 'For remixes, wrong times and songs without words online: a speech model on your PC hears the song. Pick a small or a big one in Music (F8), Lyrics models.'
          : /^loading/.test(lyr.ear || '')
            ? 'The speech model is ' + lyr.ear + '.'
            : lyr.ear == 'failed'
              ? 'The speech model could not be loaded. Switch it off and on again.'
              : lyr.ear == 'gpu'
                ? 'This graphics card cannot run the model Max. Pick another one in Music (F8), Lyrics models.'
                : 'Hears SoundCloud and the Spotify app, nothing else. The sound stays on your PC and is not kept, only the words and times found are.',
    },
    { k: 'nbLyrM', t: 'pick', n: 'Lyrics, movement', if: () => !!on(), o: () => pick(MOVE), d: () => 'How the letters come and go.' },
    { k: 'nbLyrP', t: 'pick', n: 'Lyrics, place', if: () => !!on(), o: () => pick(PLACE), d: () => 'Where the words stand.' },
    { k: 'nbLyrS', t: 'range', lo: 0.5, hi: 1.5, st: 0.05, n: 'Lyrics, size', if: () => !!on(), d: () => 'How large the letters are.' },
    { k: 'nbLyrT', t: 'range', lo: -3, hi: 3, st: 0.1, n: 'Lyrics, timing', if: () => !!on(), d: () => 'To the right the words come earlier, to the left later. It is kept for each song.', u: late },
  ];
}
