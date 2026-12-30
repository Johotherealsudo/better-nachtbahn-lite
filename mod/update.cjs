// "Update the mod": looks on the mod's GitHub page for a newer version. The same installer as in the README puts it in, after the game has closed.
// states: idle, checking, none, failed (no answer), found, game (the game itself is too old), loading, broken (could not be installed), done (just updated)
const { spawn } = require('child_process'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
const RAW = 'https://raw.githubusercontent.com/Johotherealsudo/better-nachtbahn/main';
const parts = v => (/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v) ? v.split('.').map(Number) : null);
const newer = (a, b) => {
  const x = parts(a),
    y = parts(b);
  if (!x || !y) return false;
  for (let i = 0; i < 3; i++) if (x[i] != y[i]) return x[i] > y[i];
  return false;
};

module.exports = ({ app, net, now, game, tell }) => {
  const note = path.join(app.getPath('userData'), 'nb-update.json');
  let st = { state: 'idle', now };
  const set = x => {
    tell((st = { ...st, ...x }));
    return st;
  };
  const get = async f => {
    const r = await net.fetch(`${RAW}/${f}`, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw Error('status ' + r.status);
    const t = await r.text();
    if (t.length > 1e5) throw Error('size');
    return t;
  };
  // what became of an update before this start
  try {
    const { want, dir } = JSON.parse(fs.readFileSync(note, 'utf8'));
    fs.unlinkSync(note);
    if (parts(want)) st = newer(want, now) ? { state: 'broken', now, next: want } : { state: 'done', now };
    if (st.state == 'done' && path.dirname(dir) == os.tmpdir() && path.basename(dir).startsWith('better-nachtbahn-'))
      fs.rmSync(dir, { recursive: true, force: true });
  } catch {}
  const look = async asked => {
    if (['checking', 'loading'].includes(st.state) || (!asked && st.state != 'idle')) return st;
    set({ state: 'checking' });
    try {
      const p = JSON.parse(await get('mod/package.json'));
      if (!parts(p.version)) throw Error('version');
      return set(
        !newer(p.version, now)
          ? { state: 'none' }
          : { state: parts(p.nachtbahn) && newer(p.nachtbahn, game) ? 'game' : 'found', next: p.version, needs: p.nachtbahn },
      );
    } catch {
      return set({ state: asked ? 'failed' : 'idle' });
    }
  };
  const go = async () => {
    if (!['found', 'broken'].includes(st.state)) return st;
    set({ state: 'loading' });
    try {
      const text = await get('install.ps1');
      if (!text.startsWith('# Better Nachtbahn installer')) throw Error('installer');
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'better-nachtbahn-')),
        at = f => path.join(dir, f),
        quoted = process.argv
          .slice(1)
          .map(a => `"${a.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, '$1$1')}"`)
          .join(' ');
      fs.writeFileSync(at('install.ps1'), text);
      fs.copyFileSync(path.join(__dirname, 'update.ps1'), at('update.ps1'));
      fs.writeFileSync(at('job.json'), '\ufeff' + JSON.stringify({ exe: process.execPath, args: quoted }));
      // a child ends with the game, and a detached PowerShell does not run at all; so a first one starts the second, which stays
      const ps = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32\\WindowsPowerShell\\v1.0\\powershell.exe');
      const p = spawn(
        ps,
        [
          '-NoProfile',
          '-NonInteractive',
          '-Command',
          'Start-Process -FilePath $env:NB_PS -WindowStyle Hidden -ArgumentList "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File `"$env:NB_RUN`"" -ErrorAction Stop',
        ],
        { cwd: os.tmpdir(), windowsHide: true, stdio: 'ignore', env: { ...process.env, NB_PS: ps, NB_RUN: at('update.ps1') } },
      );
      await new Promise((ok, no) => {
        p.once('exit', c => (c ? no(Error('exit ' + c)) : ok()));
        p.once('error', no);
      });
      fs.writeFileSync(note, JSON.stringify({ want: st.next, dir }));
      setTimeout(() => app.quit(), 900);
      return st;
    } catch {
      return set({ state: 'broken' });
    }
  };
  return { get: () => st, look, go };
};
module.exports.newer = newer;
