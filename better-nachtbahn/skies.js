// The skies. By day a picture and the light that belongs to it; by night the same pictures, very dark,
// where the game would draw its own night clouds.
export { skies, skyNames }

// all: average colour of the picture, far: near the horizon, near: round the sun. Measured once, linear light.
const SKIES = {
  'Golden hour': { file: 'sky-golden.jpg', haze: [0.59, 0.45, 0.35], land: [1.51, 1.26, 1.03], all: [0.562, 0.367, 0.26], far: [0.509, 0.331, 0.225] },
  'Pink sunset': { file: 'sky-pink.jpg', haze: [0.51, 0.27, 0.4], land: [1.37, 0.95, 1.04], all: [0.532, 0.234, 0.336], far: [0.494, 0.226, 0.329] },
  'Sunrise': { file: 'sky-sunrise.jpg', haze: [0.59, 0.54, 0.6], land: [1.45, 1.4, 1.34], all: [0.489, 0.43, 0.458], far: [0.512, 0.444, 0.455] },
  'Clear day': { file: 'sky-clear.jpg', haze: [0.34, 0.45, 0.72], land: [1.51, 1.69, 1.78], all: [0.459, 0.554, 0.723], far: [0.433, 0.559, 0.725] },
  'Overcast': { file: 'sky-overcast.jpg', haze: [0.16, 0.21, 0.31], land: [0.87, 0.92, 0.9], all: [0.252, 0.271, 0.297], far: [0.276, 0.295, 0.322] },
  'Storm': { file: 'sky-storm.jpg', haze: [0.11, 0.13, 0.17], land: [0.4, 0.43, 0.42], all: [0.098, 0.11, 0.124], far: [0.112, 0.126, 0.137] },
  'Blue hour': { file: 'sky-blue.jpg', haze: [0.12, 0.12, 0.22], land: [0.37, 0.41, 0.53], all: [0.085, 0.104, 0.196], far: [0.092, 0.131, 0.245] },
  'Milky Way': { file: 'sky-milky.jpg', haze: [0.04, 0.05, 0.09], land: [0.23, 0.24, 0.27], all: [0.05, 0.055, 0.083], far: [0.038, 0.05, 0.084] }
}

const skyNames = ['Original', ...Object.keys(SKIES)]

const WHITE = [1, 1, 1]

function skies(game, set) {
  // By night the shaders of the game ignore the picture. These lines let it through.
  // The haze colour is the one number a mod can send to all of them, so the strength of the sky travels in it:
  // red = 1000 * strength in thousandths + 1000 * red of the haze.
  const CHOSEN = 'uHue.r>999.'
  const NIGHT = [
    ['return dot(e,vec3(.3,.5,.2))*vec3(.00045,.00051,.00066);', `if(${CHOSEN})return e*floor(uHue.r*.001)*.001;`],
    ['if(uWas<.5)return vec3(.00042,.00044,.00050)', `if(${CHOSEN})return vec3(1.);`]
  ]
  game.shader(text => {
    if (!text.includes('#define MODS_G') || !text.includes(NIGHT[0][0])) return text
    for (const [at, line] of NIGHT) text = text.replace(at, line + at)
    text = text.replace(
      'vec3 hazeAt(vec3 d){return hazeAt_(d)*uHue;}',
      `vec3 hazeAt(vec3 d){vec3 h=uHue;if(${CHOSEN})h.r=fract(h.r*.001);return hazeAt_(d)*h;}`
    )
    return text.replace('if(uWas>.5)c=mix(c*(.55', `if(${CHOSEN}){if(n.y<-.004)c=HZ*.3;}else if(uWas>.5)c=mix(c*(.55`)
  })

  function light(sky, night) {
    const w = game.world
    if (!sky) {
      w.haze = w.land = w.trees = w.road = WHITE
      return
    }
    if (!night) {
      w.haze = sky.haze
      w.land = w.trees = w.road = sky.land
      return
    }
    // every sky is brought near the light of the game's own night, bright ones stay a little brighter
    const bright = 0.3 * sky.all[0] + 0.6 * sky.all[1] + 0.1 * sky.all[2]
    const strength = Math.max(1, Math.round(8 * (bright / 0.056) ** 0.3 / bright))
    const haze = sky.far.map(x => x * strength * 0.0006)
    w.haze = [1000 * strength + 1000 * haze[0], haze[1], haze[2]]
    w.land = w.trees = w.road = WHITE
  }

  let hung = 'Original'
  let busy = false
  game.on('before', () => {
    const night = game.world.time === 'night'
    const name = night ? set.nightSky : set.sky
    const wish = name === 'Original' ? name : name + night
    if (wish === hung || busy) return
    busy = true
    hung = wish
    const sky = SKIES[name]
    game.world.sky(sky ? sky.file : null).then(() => light(sky, night)).finally(() => { busy = false })
  })
}
