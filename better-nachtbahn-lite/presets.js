// Presets: one choice sets light, camera, sky, plants, blur, speed feel and ride cam together. Clothes, riders, sound and keys stay
// as they are. Changing one of the values by hand leads to "My own", which is remembered while another preset is tried.
export { presets, presetNames }
import { codes } from './codes.js'

const BASE = {
  light: 'Original', camera: 'Off', sky: 'Original', nightSky: 'Original', plants: 100, look: 'Original', corners: 0,
  feel: 100, view: 100, blur: 100, shake: 100, lean: 40,
  ride: false, rideLens: 100, rideDeep: 100, rideBlur: 100, rideShake: 100
}
const PRESETS = {
  'Better Nachtbahn': {},
  'Original game': { feel: 0, lean: 0 },
  'Realistic': { light: 'Real', sky: 'Clear day', plants: 150, feel: 80, shake: 80 },
  'Action camera': { camera: 'Action camera', light: 'Extreme', sky: 'Clear day', plants: 150, feel: 90, blur: 50 },
  'Body camera': { camera: 'Body camera', light: 'Real', sky: 'Overcast', plants: 200, feel: 70, blur: 50 },
  'Phone video': { camera: 'Phone video', light: 'Real', sky: 'Clear day', plants: 150, feel: 70, blur: 40, shake: 80 },
  'Cinema film': { camera: 'Film camera', light: 'Extreme', sky: 'Golden hour', plants: 200, feel: 90, shake: 60 },
  'Ride cam': { camera: 'Action camera', light: 'Real', sky: 'Sunrise', plants: 150, ride: true, rideLens: 120, feel: 120 },
  'Full speed': { light: 'Extreme', feel: 150, ride: true, rideBlur: 150, rideShake: 130 }
}
const OWN = 'My own'
const presetNames = [...Object.keys(PRESETS), OWN]
const KEYS = Object.keys(BASE)

function presets(game, mod, set) {
  const values = name => ({ ...BASE, ...PRESETS[name] })
  const now = () => Object.fromEntries(KEYS.map(k => [k, set[k]]))
  const same = (a, b) => KEYS.every(k => a[k] === b[k])
  const put = x => { for (const k of KEYS) if (k in x && typeof x[k] === typeof BASE[k] && set[k] !== x[k]) set[k] = x[k] }
  const kept = () => {
    try { return JSON.parse(mod.load('own', '')) } catch { return null }
  }
  let last = set.preset
  let own = kept()
  // a code from a friend: one of the presets if it is the same, or else My own
  const look = codes(game, set, x => {
    put(x)
    last = set.preset = Object.keys(PRESETS).find(name => same(x, values(name))) || OWN
    return last
  })
  // also in the menus, where the presets are chosen: game.every would wait there until the ride goes on
  game.on('before', () => {
    look()
    const x = now()
    if (set.preset !== last) {
      // chosen in the menu
      last = set.preset
      put(last === OWN ? own || {} : values(last))
    } else if (last !== OWN && !same(x, values(last))) {
      // a value was changed by hand
      last = set.preset = OWN
    }
    if (last !== OWN) return
    const mix = now()
    if (own && same(own, mix)) return
    own = mix
    mod.save('own', JSON.stringify(own))
  })
}
