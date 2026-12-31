import { skies, skyNames } from './skies.js'
import { outfits, outfitNames, patternNames } from './outfits.js'
import { riders, levelNames } from './riders.js'
import { smooth } from './smooth.js'
import { film, cameraNames } from './film.js'
import { light, lightNames } from './light.js'
import { presets, presetNames } from './presets.js'
import { replay } from './replay.js'
import { song, songSettings } from './song.js'
import { friends, friendSettings } from './friends.js'
import { words, wordSettings } from './words.js'
import { door, doorSettings } from './door.js'

// Better Nachtbahn Lite, by Johotherealsudo. MIT licence.
// Power, grip, traffic and score stay exactly as the game has them.

export default function (game, mod) {
  // ---- the colour looks: colours 0 to 2, contrast, and a tint for the dark and for the bright parts
  const LOOKS = {
    'Original': null,
    'Golden': { colours: 1.15, contrast: 1.1, dark: [1.06, 1.0, 0.86], bright: [1.1, 1.02, 0.84] },
    'Cold': { colours: 0.95, contrast: 1.14, dark: [0.82, 0.95, 1.22], bright: [0.92, 1.0, 1.12] },
    'Rose': { colours: 1.1, contrast: 1.08, dark: [1.1, 0.88, 1.16], bright: [1.1, 0.95, 1.04] },
    'Old film': { colours: 0.62, contrast: 0.92, dark: [0.96, 1.08, 0.94], bright: [1.08, 1.04, 0.86] },
    'Grey day': { colours: 0.4, contrast: 1.12, dark: [0.98, 1.0, 1.02], bright: [1.0, 1.0, 1.0] },
    'Dark brown': { colours: 0.55, contrast: 1.28, dark: [1.02, 0.94, 0.82], bright: [1.0, 0.92, 0.8] },
    'Black and white': { colours: 0, contrast: 1.18, dark: [1, 1, 1], bright: [1, 1, 1] }
  }

  const share = about => ({ slider: [0, 200, 10], value: 100, unit: '%', about })
  const set = mod.settings({
    ...doorSettings,
    preset: { name: 'Preset', choice: presetNames, value: 'Better Nachtbahn', about: 'Sets light, camera, sky, trees and speed together. Change one yourself and it becomes My own. To share it: tab Codes.' },
    light: { name: 'Real light', choice: lightNames, value: 'Original', about: 'Sun, long shadows and a road that mirrors. Costs frames per second.' },
    camera: { name: 'Camera', choice: cameraNames, value: 'Off', about: 'What the ride looks as if it was filmed with.' },
    feel: { name: 'Speed feel', slider: [0, 150, 5], value: 100, unit: '%', about: 'All of the next four together. It starts at 100 km/h and is full at 300.' },
    view: { name: 'Wider view', ...share('How far the view opens up at speed.') },
    blur: { name: 'Speed blur', ...share('How much longer the picture smears at speed.') },
    wind: { name: 'Wind noise', ...share('How much louder the wind gets at speed.') },
    shake: { name: 'Speed trembling', ...share('How much the view trembles at speed.') },
    lean: { name: 'Camera leans along', slider: [0, 100, 5], value: 40, unit: '%', about: 'How far the horizon tilts when you lean into a bend.' },
    sky: { name: 'Sky at dusk', choice: skyNames, value: 'Original' },
    nightSky: { name: 'Sky by night', choice: skyNames, value: 'Original' },
    plants: { name: 'More trees', slider: [100, 300, 25], value: 100, unit: '%', about: 'Thicker woods. Open fields stay open.' },
    look: { name: 'Colours', choice: Object.keys(LOOKS), value: 'Original' },
    rideCam: { name: 'Ride cam on and off', key: 'KeyU', about: 'Films like a small camera above the tank: wide, shaking, and it leans into every bend.' },
    ride: { name: 'Ride cam', switch: false, about: 'A small wide camera above the tank. The bike rides as before.' },
    rideLens: { name: 'Ride cam: lens', ...share('Wide and bent, with darker corners.') },
    rideDeep: { name: 'Ride cam: deeper lean', ...share('How much deeper the bike leans in the picture.') },
    rideBlur: { name: 'Ride cam: long exposure', ...share('How far cars, trees and road smear.') },
    rideShake: { name: 'Ride cam: engine shake', ...share('How much the engine shakes the camera.') },
    replay: { name: 'Replay', key: 'KeyZ', about: 'Plays the last two minutes of a free ride. Works while riding and in the pause menu.' },
    corners: { name: 'Dark corners', slider: [0, 100, 5], value: 0, unit: '%', about: 'Darker towards the corners, as with a real lens.' },
    outfit: { name: 'Outfit', choice: outfitNames, value: 'Original', about: 'Sleeves and gloves. The next five count for Own colours.' },
    pattern: { name: 'Own pattern', choice: patternNames, value: 'Racing' },
    sleeve: { name: 'Own sleeves', color: '#121316' },
    sleeve2: { name: 'Own sleeves, pattern', color: '#f2c511' },
    glove: { name: 'Own gloves', color: '#121316' },
    glove2: { name: 'Own gloves, fingers', color: '#f2c511' },
    riders: { name: 'Computer riders', slider: [0, 3, 1], value: 0, about: 'They ride with you in a free ride. For a race press G, tab Modes.' },
    level: { name: 'How strong they are', choice: levelNames, value: 'Normal' },
    distance: { name: 'Length of a race', slider: [2, 20, 1], value: 5, unit: 'km' },
    ...songSettings,
    ...wordSettings,
    ...friendSettings
  })

  // ---- how fast it feels: 0 up to 100 km/h, 1 from 300 km/h on, soft at both ends, times the slider
  function strength() {
    const t = Math.min(1, Math.max(0, (game.bike.kmh - 100) / 200))
    return t * t * (3 - 2 * t) * set.feel / 100
  }

  let time = 0
  let feel = 0      // follows strength() softly, so that a jump in speed is no jump in the picture
  let tilt = 0
  let ride = 0      // the ride cam: 0 off, 1 on, in between for a moment while it is switched
  const FORWARD = new game.three.Vector3(0, 0, 1)
  const turn = new game.three.Quaternion()
  const tremble = new game.three.Euler()

  game.on('before', dt => {
    const soft = 1 - Math.exp(-Math.min(dt, 0.1) * 6)
    const riding = game.riding
    time += dt
    feel += ((riding ? strength() : 0) - feel) * soft
    ride = Math.min(1, Math.max(0, ride + (set.ride ? dt : -dt) / 0.45))
    tilt += ((riding ? game.bike.lean * Math.max(ride, set.lean / 100) * 0.5 : 0) - tilt) * soft
  })

  // ---- the camera: wider with speed, tilted in a bend, trembling a little
  game.on('camera', camera => {
    if (film_.on && !film_.saddle) {
      camera.fov = film_.fov()
      return camera.updateProjectionMatrix()
    }
    const riding = game.riding
    const degrees = filmed.fov()
    const lens = riding ? Math.max(7 * ride * set.rideLens / 100, degrees, 0) + Math.min(0, degrees) : 0
    camera.fov += 13 * feel * set.view / 100 + lens
    camera.updateProjectionMatrix()
    camera.quaternion.multiply(turn.setFromAxisAngle(FORWARD, -tilt * Math.PI / 180))
    const much = 0.0011 * feel * set.shake / 100 * shaking()
    tremble.set(
      much * (Math.sin(time * 83) + 0.6 * Math.sin(time * 131)),
      much * 0.6 * Math.sin(time * 71 + 1),
      much * (Math.sin(time * 97 + 2) + 0.5 * Math.sin(time * 149))
    )
    camera.quaternion.multiply(turn.setFromEuler(tremble))
    if (!riding) return
    // the engine shakes the ride cam, the body of the rider sways the chosen camera
    const calm = shaking()
    const engine = a => ride * set.rideShake / 100 * calm * [0.0021, 0.0013, 0.0026][a] * (0.35 + 0.65 * Math.min(1, game.bike.speed / 70)) *
      (Math.sin(time * [131, 97, 113][a] + a) * 0.55 + Math.sin(time * [211, 167, 187][a]) * 0.3 + Math.sin(time * [23, 17, 29][a] + 2 * a) * 0.5)
    tremble.set(engine(0) + calm * filmed.sway(time, 0) + 0.03 * ride, engine(1) + calm * filmed.sway(time, 1), engine(2) + calm * filmed.sway(time, 2))
    camera.quaternion.multiply(turn.setFromEuler(tremble))
    // it sits a little higher and further back than the eyes
    if (ride) camera.position.add(back.set(0, 0.13 * ride, 0.24 * ride).applyQuaternion(camera.quaternion))
  })
  const back = new game.three.Vector3()

  // the ride cam shows the bike leaning deeper than it does
  game.change('chain.bikeOn', old => (bike, ...rest) => {
    const place = old(bike, ...rest)
    if (ride && bike.lean) place[5] -= game.get('chain.soft')(bike.lean) * 0.2 * ride * set.rideDeep / 100
    return place
  })

  // Somebody who has turned "Camera shake" down in Settings gets no trembling from here either.
  function shaking() {
    return game.get('settings.settings').shake
  }

  // ---- the blur: the game smears the picture along the way the bike has moved, here it is told a longer way
  const longer = new game.three.Vector3()
  // On the one object that draws, not on its class: the game itself sits on the class and would report two mods in conflict.
  game.change('main.post.render', () => function (scene, camera, turned, moved, ...rest) {
    const outside = film_.on && !film_.saddle
    const more = outside ? 0 : 1.1 * feel * set.blur / 100 + 1.5 * ride * set.rideBlur / 100 * Math.min(1, game.bike.speed / 40)
    if (more > 0.001) moved = longer.copy(moved).multiplyScalar(1 + more)
    if (set.light !== 'Original') lit.begin(camera, rest[2])
    if (sung) sung.begin(camera)
    return Object.getPrototypeOf(this).render.call(this, scene, camera, turned, moved, ...rest)
  })

  // ---- the wind: up to two and a half times as loud
  let wind = 1
  game.every(0.2, () => {
    const now = Math.round((1 + 1.5 * feel * set.wind / 100) * 10) / 10
    if (now !== wind) game.tune({ wind: wind = now })
  })

  // ---- the colours: a few lines for the finished picture, written anew only when a setting changes
  const number = x => Number(x).toFixed(3)
  const colour = c => 'vec3(' + c.map(number).join(', ') + ')'

  function paint() {
    const look = LOOKS[set.look]
    const corners = set.corners / 100
    if (!look && !corners) return game.screen.filter('')
    const lines = []
    if (look) lines.push(
      'float grey = dot(c, vec3(0.3, 0.6, 0.1));',
      'c = mix(vec3(grey), c, ' + number(look.colours) + ');',
      'c = mix(c, c * c * (3.0 - 2.0 * c), ' + number((look.contrast - 1) * 2) + ');',
      'c *= mix(' + colour(look.dark) + ', ' + colour(look.bright) + ', smoothstep(0.05, 0.6, grey));'
    )
    if (corners) lines.push(
      'vec2 p = uv - 0.5;',
      'c *= 1.0 - ' + number(corners) + ' * smoothstep(0.12, 0.62, dot(p, p) * 1.4);'
    )
    game.screen.filter('vec3 look(vec3 c, vec2 uv) {\n' + lines.join('\n') + '\nreturn clamp(c, 0.0, 1.0);\n}')
  }
  let painted = ''
  let trees = 100
  game.on('key', code => {
    if (code !== set.rideCam) return
    set.ride = !set.ride
    game.screen.say(set.ride ? 'Ride cam on' : 'Ride cam off')
  })
  game.on('before', () => {
    const wish = set.look + set.corners
    if (wish !== painted) { painted = wish; paint() }
    if (set.plants !== trees) { trees = set.plants; game.tune({ trees: trees / 100 }) }
  })

  const filmed = film(game, mod, set, { lens: () => ride * set.rideLens / 100 })
  const lit = light(game, mod, set)
  skies(game, set)
  outfits(game, mod, set)
  const film_ = replay(game, mod, set, riders(game, set))
  presets(game, mod, set)
  smooth(game, mod)
  door(game, mod, set)
  const played = song(game, set)
  const sung = words(game, set, film_, () => played.tint())
  friends(game, set)
}
