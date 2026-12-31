// A preset as a text to send to a friend, the same kind of text as in the big Better Nachtbahn (it begins with NBP1), so both mods
// read each other's. What only Lite has travels in "lite"; the big mod skips it. Every value is checked before it counts.
export { codes, write, read }
import { skyNames } from './skies.js'
import { cameraNames } from './film.js'
import { lightNames } from './light.js'

const LOOK = {
  'Original': 'natural', 'Golden': 'nbGold', 'Cold': 'nbCold', 'Rose': 'nbRose', 'Old film': 'nbFilm',
  'Grey day': 'nbDay', 'Dark brown': 'nbDark', 'Black and white': 'nbMono'
}
const LIGHT = { 'Original': 'original', 'Real': 'real', 'Extreme': 'extreme' }
const CAMERA = { 'Off': 'off', 'Action camera': 'action', 'Body camera': 'body', 'Film camera': 'film', 'Phone video': 'phone' }
const SKY = {
  'Original': 'original', 'Golden hour': 'golden', 'Pink sunset': 'pink', 'Sunrise': 'sunrise', 'Clear day': 'clear',
  'Overcast': 'overcast', 'Storm': 'storm', 'Blue hour': 'blue', 'Milky Way': 'milky'
}
const TREES = { original: 100, more: 150, dense: 200, jungle: 300 }
const back = (list, id) => Object.keys(list).find(name => list[name] === id)

// what may stand in "lite", in this order: a list of names, true for a switch, or [from, to, step]
const RULES = {
  light: lightNames, camera: cameraNames, sky: skyNames, nightSky: skyNames, plants: [100, 300, 25], look: Object.keys(LOOK), corners: [0, 100, 5],
  feel: [0, 150, 5], view: [0, 200, 10], blur: [0, 200, 10], shake: [0, 200, 10], lean: [0, 100, 5],
  ride: true, rideLens: [0, 200, 10], rideDeep: [0, 200, 10], rideBlur: [0, 200, 10], rideShake: [0, 200, 10]
}
const KEYS = Object.keys(RULES)
function fits(rule, x) {
  if (rule === true) return typeof x === 'boolean'
  if (typeof rule[0] === 'string') return rule.includes(x)
  return typeof x === 'number' && x >= rule[0] && x <= rule[1]
}
const step = (key, x) => {
  const [from, to, by] = RULES[key]
  return Math.min(to, Math.max(from, Math.round(x / by) * by))
}

function write(set) {
  const trees = set.plants < 125 ? 'original' : set.plants < 175 ? 'more' : set.plants < 250 ? 'dense' : 'jungle'
  const big = {
    nbReal: LIGHT[set.light], nbGreen: trees, nbSky: SKY[set.sky], speedFeel: set.feel / 100, sfAdv: false,
    nbRide: set.ride, nbRdLean: 1, nbRdDeep: set.rideDeep / 100, nbRdBlur: set.rideBlur / 100, nbRdLens: set.rideLens / 100, nbRdShake: set.rideShake / 100,
    shake: Math.min(1, set.shake / 100), nbCam: CAMERA[set.camera], nbSkyN: SKY[set.nightSky], fov: 84, blur: Math.min(1, set.blur / 100),
    look: 'natural', grain: 'off', toneDusk: LOOK[set.look], toneDuskK: 1, toneNight: LOOK[set.look], toneNightK: 1,
    lite: KEYS.map(k => Array.isArray(RULES[k]) && typeof RULES[k][0] === 'string' ? RULES[k].indexOf(set[k]) : set[k])
  }
  return 'NBP1.' + btoa(JSON.stringify(big)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

// gives the values for the settings, or null
function read(text) {
  const found = /^NBP1\.([A-Za-z0-9_-]{8,900})$/.exec(String(text).replace(/\s+/g, ''))
  if (!found) return null
  let x
  try { x = JSON.parse(atob(found[1].replace(/-/g, '+').replace(/_/g, '/'))) } catch { return null }
  if (!x || typeof x !== 'object') return null
  const out = {}
  if (x.lite !== undefined) {
    if (!Array.isArray(x.lite) || x.lite.length !== KEYS.length) return null
    KEYS.forEach((k, i) => { out[k] = typeof RULES[k][0] === 'string' ? RULES[k][x.lite[i]] : x.lite[i] })
  } else {
    // from the big mod: what Lite has as well, the rest as Lite comes
    const part = (key, value) => typeof value === 'number' && value >= 0 && value <= 2 ? step(key, value * 100) : NaN
    Object.assign(out, {
      light: back(LIGHT, x.nbReal), camera: back(CAMERA, x.nbCam ?? 'off'), sky: back(SKY, x.nbSky), nightSky: back(SKY, x.nbSkyN ?? 'original'),
      plants: Object.hasOwn(TREES, x.nbGreen) ? TREES[x.nbGreen] : NaN, look: back(LOOK, x.toneDusk) || 'Original', corners: 0,
      feel: part('feel', x.speedFeel), view: 100, blur: part('blur', x.blur ?? 1), shake: part('shake', x.shake), lean: x.speedFeel === 0 ? 0 : 40,
      ride: x.nbRide, rideLens: part('rideLens', x.nbRdLens), rideDeep: part('rideDeep', x.nbRdDeep), rideBlur: part('rideBlur', x.nbRdBlur), rideShake: part('rideShake', x.nbRdShake)
    })
  }
  return KEYS.every(k => fits(RULES[k], out[k])) ? out : null
}

// The page in the mod menu (G). A mod may not touch the clipboard, the player may: so there are two fields, for Ctrl+C and for Ctrl+V.
function codes(game, set, use) {
  const FIELD = {
    display: 'block', width: '100%', boxSizing: 'border-box', margin: '6px 0 20px', padding: '10px 12px', font: '14px monospace', color: '#fff',
    background: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.25)', userSelect: 'text'
  }
  let page = null
  let mine = null
  let looked = 0
  const make = (tag, text, style) => {
    const e = document.createElement(tag)
    e.textContent = text
    Object.assign(e.style, style)
    page.append(e)
    return e
  }
  const show = () => {
    const code = write(set)
    if (mine.value === code) return
    mine.value = code
    if (document.activeElement === mine) mine.select()
  }
  game.add.page({ name: 'Codes', open(element) {
    page = element
    make('div', 'Your preset as a code. Click it, press Ctrl+C and send it to a friend:', {})
    mine = make('input', '', FIELD)
    mine.readOnly = true
    mine.addEventListener('focus', () => mine.select())
    mine.addEventListener('click', () => mine.select())
    show()
    make('div', 'A code from a friend. Click here and press Ctrl+V:', {})
    const theirs = make('input', '', FIELD)
    theirs.placeholder = 'NBP1...'
    theirs.maxLength = 2000
    theirs.spellcheck = false
    const button = make('button', 'Use this code', {})
    const told = make('div', 'Codes from the big Better Nachtbahn work too. Clothes, riders, sound and keys are not part of a code.', { marginTop: '16px', opacity: '.75' })
    const take = () => {
      const x = read(theirs.value)
      if (!x) { told.textContent = theirs.value.trim() ? 'This is not a whole preset code. Copy it again, from NBP1 to the end.' : 'Paste a code first.'; return }
      told.textContent = 'Done. Your preset is now: ' + use(x)
      theirs.value = ''
      show()
    }
    button.addEventListener('click', take)
    // what is typed here is not for the game
    for (const field of [mine, theirs]) for (const kind of ['keydown', 'keyup']) field.addEventListener(kind, e => {
      e.stopPropagation()
      if (kind === 'keydown' && e.code === 'Enter' && field === theirs) take()
    })
  } })
  // called with every picture: keeps the code true while the page is open
  return () => {
    const t = performance.now()
    if (!mine || t - looked < 300) return
    looked = t
    if (mine.offsetParent) show()
  }
}
