// The helper that asks Windows about the Spotify app: started when the player chooses Spotify, ended with the game.
const { spawn } = require('child_process'),
  path = require('path');
const WORDS = ['play', 'pause', 'next', 'prev', 'shuffle', 'repeat'];
// one line of the helper as news for the page; null when it is not one
const news = (line, state) => {
  let x;
  try {
    x = JSON.parse(line);
  } catch {
    return null;
  }
  if (!x || typeof x != 'object') return null;
  if (typeof x.art == 'string') {
    const type = { '/9j/': 'jpeg', iVBO: 'png', UklG: 'webp' }[x.art.slice(0, 4)];
    state.cover = type && /^[A-Za-z0-9+/=]+$/.test(x.art) ? `data:image/${type};base64,${x.art}` : '';
    return state.song ? { ...state.song, cover: state.cover } : null;
  }
  if (x.none) {
    state.song = null;
    state.cover = '';
    return { none: true, title: '' };
  }
  const t = v => String(v || '').slice(0, 200),
    n = v => Math.max(0, +v || 0);
  state.song = {
    title: t(x.title),
    artist: t(x.artist),
    paused: !!x.paused,
    pos: n(x.pos),
    dur: n(x.dur),
    shuffle: !!x.shuffle,
    repeat: x.repeat == 'one' || x.repeat == 'all' ? x.repeat : '',
    off: [x.canShuffle ? '' : 'shuffle', x.canRepeat ? '' : 'repeat'].filter(Boolean),
  };
  return { ...state.song, cover: state.cover };
};
module.exports = send => {
  let child = null,
    last = null,
    falls = 0,
    again = null;
  const stop = () => {
    clearTimeout(again);
    const c = child;
    child = last = null;
    c?.stdin.end();
  }; // the helper ends when its input does
  const start = () => {
    if (child) {
      if (last) send(last);
      return true;
    }
    clearTimeout(again);
    if (process.platform != 'win32') return false;
    const state = { song: null, cover: '' },
      born = Date.now();
    let rest = '';
    const c = (child = spawn(
      path.join(process.env.SystemRoot || 'C:\\Windows', 'System32\\WindowsPowerShell\\v1.0\\powershell.exe'),
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'spotify.ps1')],
      { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] },
    ));
    c.stdin.on('error', () => {});
    c.stdout.setEncoding('utf8');
    c.stdout.on('data', d => {
      rest += d;
      if (rest.length > 8e6) rest = '';
      let i;
      while ((i = rest.indexOf('\n')) >= 0) {
        const x = news(rest.slice(0, i), state);
        rest = rest.slice(i + 1);
        if (x && child === c) send((last = x));
      }
    });
    let over = false;
    const end = () => {
      if (over) return;
      over = true;
      if (child !== c) return;
      child = last = null;
      falls = Date.now() - born > 60000 ? 1 : falls + 1;
      if (falls < 4) again = setTimeout(start, 1500);
      else {
        falls = 0;
        send({ title: '', broken: true });
      }
    };
    c.on('error', end);
    c.on('exit', end);
    return true;
  };
  const tell = (w, k) => {
    const line = w == 'seek' ? (k >= 0 && k <= 1 ? 'seek ' + (+k).toFixed(4) : '') : WORDS.includes(w) ? w : '';
    if (!line || !child) return false;
    child.stdin.write(line + '\n');
    return true;
  };
  return { start, stop, tell };
};
module.exports.news = news;
