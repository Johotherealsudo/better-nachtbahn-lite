// Better Nachtbahn, the phone on the handlebar: a picture the game lays over its map while a song is loaded. Layout and colours are the player's choice.
(() => {
  const NB = window.NB,
    W = 1024,
    H = 462,
    STRIP = 132,
    FONT = '"Segoe UI","Helvetica Neue",Arial,sans-serif';
  NB.LAYOUT = { cover: 'Cover', full: 'Full cover', record: 'Record', text: 'Big text', map: 'Map and song', off: 'Map only' };
  NB.COLOUR = {
    auto: 'From the cover',
    orange: '#ff5500',
    red: '#ef4b35',
    yellow: '#ffc23d',
    green: '#3ddc84',
    blue: '#4aa3ff',
    purple: '#a974ff',
    pink: '#ff5fa2',
    white: '#ffffff',
  };
  NB.BACK = { blur: 'Blurred cover', dark: 'Dark', light: 'Light', colour: 'Colour' };
  const DEMO = { title: 'Your song', artist: 'The artist', paused: false, pos: 83, dur: 214 },
    has = (o, k) => Object.hasOwn(o, k);
  NB.look = () => ({
    layout: has(NB.LAYOUT, NB.G.nbPhLay) ? NB.G.nbPhLay : 'cover',
    colour: has(NB.COLOUR, NB.G.nbPhCol) ? NB.G.nbPhCol : 'auto',
    back: has(NB.BACK, NB.G.nbPhBack) ? NB.G.nbPhBack : 'blur',
    time: NB.G.nbPhTime !== false,
  });
  NB.time = s => {
    s = Math.max(0, Math.floor(s || 0));
    const h = Math.floor(s / 3600),
      m = Math.floor(s / 60) % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0');
  };
  // the liveliest colour of a picture (r,g,b,a,…), bright enough to be read on black; white for a grey picture
  NB.lively = d => {
    let r = 0,
      g = 0,
      b = 0,
      n = 0;
    for (let i = 0; i < d.length; i += 4) {
      const hi = Math.max(d[i], d[i + 1], d[i + 2]),
        lo = Math.min(d[i], d[i + 1], d[i + 2]),
        k = (hi - lo) ** 2 / 255;
      r += d[i] * k;
      g += d[i + 1] * k;
      b += d[i + 2] * k;
      n += k;
    }
    if (n / (d.length / 4) < 0.4) return '#ffffff';
    const up = 235 / Math.max(r, g, b);
    [r, g, b] = [r, g, b].map(x => x * up);
    const l = 0.299 * r + 0.587 * g + 0.114 * b,
      w = l < 130 ? (130 - l) / (255 - l) : 0;
    return (
      '#' +
      [r, g, b]
        .map(x =>
          Math.round(x + (255 - x) * w)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    );
  };
  if (typeof document === 'undefined') return;

  const make = (w, h) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    },
    cv = (NB.canvas = make(W, H)),
    out = cv.getContext('2d'),
    grounds = new Map();
  let cover = null,
    tint = '#ff5500';
  NB.setCover = i => {
    cover = i;
    tint = '#ff5500';
    grounds.clear();
    if (i) {
      const c = make(24, 24).getContext('2d', { willReadFrequently: true });
      c.drawImage(i, 0, 0, 24, 24);
      tint = NB.lively(c.getImageData(0, 0, 24, 24).data);
    }
  };
  const font = (g, px, weight = 700) => (g.font = `${weight} ${px}px ${FONT}`);
  // breaks text into at most n lines of width w, the last one shortened with …
  function lines(g, text, w, n) {
    const l = [];
    let rest = String(text).trim();
    while (rest && l.length < n) {
      if (g.measureText(rest).width <= w) {
        l.push(rest);
        break;
      }
      const last = l.length == n - 1;
      let cut = rest.length;
      while (cut > 1 && g.measureText(rest.slice(0, cut) + (last ? '…' : '')).width > w) cut--;
      if (!last) {
        const gap = rest.lastIndexOf(' ', cut);
        if (gap > 0) cut = gap;
      }
      l.push(rest.slice(0, cut).trim() + (last ? '…' : ''));
      rest = rest.slice(cut).trim();
    }
    return l;
  }
  // the background is painted once and kept, blurring is too slow for every picture
  function ground(kind, colour, h) {
    const key = [kind, kind == 'colour' ? colour : '', h].join();
    if (grounds.has(key)) return grounds.get(key);
    if (grounds.size > 12) grounds.clear();
    const c = make(W, h),
      g = c.getContext('2d');
    grounds.set(key, c);
    g.fillStyle = kind == 'light' ? '#f3f5f7' : '#0c0e12';
    g.fillRect(0, 0, W, h);
    if (kind == 'blur' && cover) {
      g.filter = 'blur(40px) brightness(.42) saturate(1.3)';
      g.drawImage(cover, -80, (h - W) / 2 - 80, W + 160, W + 160);
    }
    if (kind == 'colour') {
      const l = g.createLinearGradient(0, 0, W, h);
      l.addColorStop(0, colour + 'b0');
      l.addColorStop(1, colour + '40');
      g.fillStyle = l;
      g.fillRect(0, 0, W, h);
      g.fillStyle = '#00000060';
      g.fillRect(0, 0, W, h);
    }
    return c;
  }
  const note = (g, x, y, s) => {
    g.fillStyle = '#0c0e12';
    g.beginPath();
    g.ellipse(x - s * 0.35, y + s * 0.6, s * 0.42, s * 0.32, -0.3, 0, 7);
    g.fill();
    g.fillRect(x - s * 0.06, y - s * 0.9, s * 0.13, s * 1.5);
    g.fillRect(x - s * 0.06, y - s * 0.9, s * 0.7, s * 0.3);
  };
  const picture = (g, x, y, s, r, colour) => {
    g.save();
    g.beginPath();
    g.roundRect(x, y, s, s, r);
    g.clip();
    if (cover) g.drawImage(cover, x, y, s, s);
    else {
      g.fillStyle = colour;
      g.fillRect(x, y, s, s);
      note(g, x + s / 2, y + s / 2, s * 0.3);
    }
    g.restore();
  };
  const state = (g, s, x, y, k, colour) => {
    g.fillStyle = colour;
    if (s.paused) {
      g.fillRect(x, y, k * 0.3, k);
      g.fillRect(x + k * 0.52, y, k * 0.3, k);
    } else {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + k * 0.88, y + k / 2);
      g.lineTo(x, y + k);
      g.fill();
    }
  };
  // how far the song is: a bar from x to x + w, the times under it
  function bar(g, s, x, y, w, colour, ink, times) {
    g.fillStyle = ink + '40';
    g.beginPath();
    g.roundRect(x, y, w, 12, 6);
    g.fill();
    g.fillStyle = colour;
    g.beginPath();
    g.roundRect(x, y, Math.max(12, w * Math.min(1, s.pos / s.dur)), 12, 6);
    g.fill();
    if (times) {
      font(g, 42, 600);
      g.fillStyle = ink;
      g.fillText(NB.time(s.pos), x, y + 58);
      g.textAlign = 'right';
      g.fillText(NB.time(s.dur), x + w, y + 58);
      g.textAlign = 'left';
      if (s.paused) state(g, s, x + w / 2 - 14, y + 26, 34, ink);
    }
  }
  // title from the baseline y on in at most two lines, the artist under it
  const words = (g, s, x, w, y, big, small, ink, dim) => {
    font(g, big);
    g.fillStyle = ink;
    for (const t of lines(g, s.title, w, 2)) {
      g.fillText(t, x, y);
      y += big * 1.1;
    }
    font(g, small, 500);
    g.fillStyle = dim;
    g.fillText(lines(g, s.artist, w, 1)[0] || '', x, y - big * 1.1 + small * 1.35);
  };
  const two = (g, s, w, big) => {
    font(g, big);
    return lines(g, s.title, w, 2).length > 1;
  };

  // paints song s in the chosen look, W wide; h is the height left above the other riders, turn the angle of the record
  NB.drawSong = (g, s, look, h = H, turn = 0) => {
    const { layout, back } = look,
      colour = look.colour == 'auto' ? tint : NB.COLOUR[look.colour],
      timed = look.time && s.dur > 0,
      tight = h < H,
      light = back == 'light',
      ink = light ? '#0c0e12' : '#ffffff',
      dim = light ? '#3c444d' : '#dde3e8';
    // the colour for bars and marks; a pale one from the cover is darkened on the light background
    const pale =
        light &&
        parseInt(colour.slice(1, 3), 16) * 0.299 +
          parseInt(colour.slice(3, 5), 16) * 0.587 +
          parseInt(colour.slice(5, 7), 16) * 0.114 >
          150,
      strong = pale
        ? '#' +
          [1, 3, 5]
            .map(i =>
              Math.round(parseInt(colour.slice(i, i + 2), 16) * 0.55)
                .toString(16)
                .padStart(2, '0'),
            )
            .join('')
        : colour;
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    if (layout == 'off') return;
    if (layout == 'map') {
      const t = 168,
        y = h - t;
      g.drawImage(ground(back, colour, H), 0, H - t, W, t, 0, y, W, t);
      picture(g, 18, y + 20, 130, 12, colour);
      font(g, 60);
      g.fillStyle = ink;
      g.fillText(lines(g, s.title, W - 300, 1)[0] || '', 176, y + 74);
      font(g, 50, 500);
      g.fillStyle = dim;
      g.fillText(lines(g, s.artist, W - 300, 1)[0] || '', 176, y + 136);
      state(g, s, W - 92, y + 56, 60, strong);
      if (timed) {
        g.fillStyle = strong;
        g.fillRect(0, y, W * Math.min(1, s.pos / s.dur), 9);
      }
      return;
    }
    if (layout == 'full') {
      if (cover) g.drawImage(cover, 0, (h - W) / 2, W, W);
      else g.drawImage(ground('colour', colour, h), 0, 0);
      const l = g.createLinearGradient(0, h * 0.1, 0, h);
      l.addColorStop(0, '#00000000');
      l.addColorStop(0.7, '#000000c8');
      l.addColorStop(1, '#000000f0');
      g.fillStyle = l;
      g.fillRect(0, 0, W, h);
      const w = W - 200,
        foot = h - (timed ? 68 : 38);
      words(g, s, 48, w, foot - 76 - (two(g, s, w, 84) ? 92 : 0), 84, 56, '#fff', '#e8ecef');
      state(g, s, W - 118, foot - 76, 74, colour);
      if (timed) bar(g, s, 48, h - 36, W - 96, colour, '#ffffff');
      return;
    }
    g.drawImage(ground(back, colour, h), 0, 0);
    if (layout == 'text') {
      const w = W - 104,
        big = tight ? 92 : 112,
        t = two(g, s, w, big);
      g.fillStyle = strong;
      g.fillRect(0, 0, 18, h);
      words(g, s, 56, w, (tight ? 88 : 114) + (t ? 0 : big * 0.45), big, tight ? 52 : 62, ink, light ? dim : strong);
      if (timed) bar(g, s, 56, h - (tight ? 26 : 78), w, strong, ink, !tight);
      else if (!tight) state(g, s, 56, h - 78, 56, strong);
      return;
    }
    const c = h * 0.8,
      cy = (h - c) / 2,
      cx = cy + 14;
    if (layout == 'record') {
      const R = c * 0.56;
      g.save();
      g.translate(cx + c / 2, h / 2);
      g.fillStyle = '#343a42';
      g.beginPath();
      g.arc(0, 0, R, 0, 7);
      g.fill();
      g.lineWidth = 4;
      g.strokeStyle = '#5b646e';
      g.stroke();
      g.lineWidth = 3;
      g.strokeStyle = '#0b0c0f';
      for (let r = R * 0.62; r < R * 0.97; r += R * 0.07) {
        g.beginPath();
        g.arc(0, 0, r, 0, 7);
        g.stroke();
      }
      g.rotate(turn);
      g.fillStyle = '#ffffff38';
      for (const a of [0, Math.PI]) {
        g.beginPath();
        g.moveTo(0, 0);
        g.arc(0, 0, R * 0.97, a, a + 0.42);
        g.fill();
      }
      const k = R * 0.55;
      g.beginPath();
      g.arc(0, 0, k, 0, 7);
      g.save();
      g.clip();
      if (cover) g.drawImage(cover, -k, -k, 2 * k, 2 * k);
      else {
        g.fillStyle = colour;
        g.fillRect(-k, -k, 2 * k, 2 * k);
      }
      g.restore();
      g.lineWidth = 7;
      g.strokeStyle = colour;
      g.stroke();
      g.fillStyle = '#07080a';
      g.beginPath();
      g.arc(0, 0, R * 0.07, 0, 7);
      g.fill();
      g.restore();
    } else picture(g, cx, cy, c, 20, colour);
    const x = cx + c + (layout == 'record' ? 62 : 40),
      w = W - x - 40,
      big = tight ? 60 : 74;
    words(g, s, x, w, cy + (tight ? 50 : 60) + (two(g, s, w, big) ? 0 : big * 0.5), big, tight ? 46 : 54, ink, dim);
    if (timed) bar(g, s, x, h - cy - (tight ? 12 : 62), w, strong, ink, !tight);
    else state(g, s, x, h - cy - (tight ? 44 : 64), tight ? 42 : 60, strong);
  };
  NB.demo = () => NB.now || DEMO;

  // the other riders along the lower edge, over the map or the song
  function friends(l) {
    const g = out,
      w = W / l.length;
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#0b0e12f2';
    g.fillRect(0, H - STRIP, W, STRIP);
    l.forEach((r, i) => {
      const x = i * w + 26;
      g.fillStyle = r.colour;
      g.fillRect(x, H - 114, 12, 96);
      font(g, 54);
      g.fillStyle = '#fff';
      g.fillText(lines(g, r.name, w - 70, 1)[0] || '', x + 30, H - 76);
      font(g, 48, 500);
      g.fillStyle = '#d5dde4';
      g.fillText(r.gap, x + 30, H - 22);
    });
  }
  NB.turn = 0;
  NB.paint = () => {
    const strip = NB.mp?.strip || [],
      s = NB.now,
      look = NB.look(),
      song = !!s && look.layout != 'off';
    NB.on = !!s;
    NB.shown = song || strip.length > 0;
    NB.rev++;
    NB.dirty = true;
    out.clearRect(0, 0, W, H);
    if (song) NB.drawSong(out, s, look, strip.length ? H - STRIP : H, NB.turn);
    if (strip.length) friends(strip);
  };
  // redraws only when the line of the other riders has changed
  let last = '[]';
  NB.repaint = () => {
    const k = JSON.stringify(NB.mp.strip);
    if (k != last) {
      last = k;
      NB.paint();
    }
  };
  // the record turns while the song plays on the road; every other look stands still between two seconds
  setInterval(() => {
    if (NB.now && !NB.now.paused && NB.look().layout == 'record' && NB.riding()) {
      NB.turn = (NB.turn + 0.14) % (2 * Math.PI);
      NB.paint();
    }
  }, 66);
})();
