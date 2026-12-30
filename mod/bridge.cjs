// The only door between the game's page and the desktop side of the mod.
const { contextBridge, ipcRenderer: i } = require('electron');
if (location.href.startsWith('app://game/'))
  contextBridge.exposeInMainWorld('nbmod', {
    place: r => i.send('nb:place', r && { x: +r.x, y: +r.y, width: +r.width, height: +r.height }),
    nav: n => i.send('nb:nav', String(n)),
    sc: m => i.invoke('nb:sc', m),
    vol: k => i.send('nb:vol', +k),
    mp: m => i.invoke('nb:mp', m),
    onMp: f => {
      i.on('nb:mp', (_, x) => f(x));
    },
    sp: m => i.invoke('nb:sp', m),
    onSpotify: f => {
      i.on('nb:spotify', (_, x) => f(x));
    },
    up: d => i.invoke('nb:up', String(d)),
    onUp: f => {
      i.on('nb:up', (_, x) => f(x));
    },
    onState: f => {
      i.on('nb:state', (_, x) => f(x));
    },
    onClose: f => {
      i.on('nb:close', () => f());
    },
  });
