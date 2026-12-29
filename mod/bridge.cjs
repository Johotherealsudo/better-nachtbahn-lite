// The only door between the game's page and the desktop side of the mod.
const { contextBridge, ipcRenderer: i } = require('electron');
if (location.href.startsWith('app://game/')) contextBridge.exposeInMainWorld('nbmod', {
  place: r => i.send('nb:place', r && { x: +r.x, y: +r.y, width: +r.width, height: +r.height }), nav: n => i.send('nb:nav', String(n)), vol: k => i.send('nb:vol', +k),
  onState: f => { i.on('nb:state', (_, x) => f(x)) }, onClose: f => { i.on('nb:close', () => f()) },
});
