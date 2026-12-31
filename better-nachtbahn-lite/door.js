// The way to music, friends and lyrics. They live in a window of the big Better Nachtbahn over the game, because a mod has no internet.
// F8 always opens it; here are a button in the menus and a key of your choice. Without the big mod this file does nothing.
export { door, doorSettings }

const plus = window.nbplus && window.nbplus.open ? window.nbplus : null
const doorSettings = plus ? {
  menuKey: { name: 'Music, friends, lyrics', key: 'F8', about: 'Opens the window for them. F8 works as well, whatever you choose. There is a button in the main menu and in the pause menu too.' }
} : {}

function door(game, mod, set) {
  if (!plus) return
  // the big mod hears F8 by itself, before the game does
  game.on('key', code => { if (code === set.menuKey && code !== 'F8') plus.open(code) })

  const made = []
  for (const page of ['p-start', 'p-pause']) {
    const settings = document.querySelector('#' + page + ' [data-a="settings"]')
    if (!settings) continue
    const button = document.createElement('button')
    button.textContent = 'Music, friends, lyrics'
    button.className = 'nb-door'
    button.addEventListener('click', () => plus.open(set.menuKey))
    settings.before(button)
    made.push(button)
  }
  mod.onOff(() => { for (const button of made) button.remove() })
}
