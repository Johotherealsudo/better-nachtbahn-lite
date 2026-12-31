import looks from './looks.js'

// The song of the big Better Nachtbahn on the phone. Without it this file does nothing: a mod has no internet and plays no music from there.
const plus = window.nbplus
const LAYOUTS = { 'Cover': 'cover', 'Full cover': 'full', 'Record': 'record', 'Big text': 'text', 'Map and song': 'map', 'Map only': 'off' }
const COLOURS = { 'From the cover': 'auto', 'Orange': 'orange', 'Red': 'red', 'Yellow': 'yellow', 'Green': 'green', 'Blue': 'blue', 'Purple': 'purple', 'Pink': 'pink', 'White': 'white' }
const BACKS = { 'Blurred cover': 'blur', 'Dark': 'dark', 'Light': 'light', 'Colour': 'colour' }

export const songSettings = plus ? {
  songLook: { name: 'Song on the phone', choice: Object.keys(LAYOUTS), value: 'Cover', about: 'F8 opens the music. Spotify shows up by itself while its app plays.' },
  songColour: { name: 'Song, colour', choice: Object.keys(COLOURS), value: 'From the cover' },
  songBack: { name: 'Song, background', choice: Object.keys(BACKS), value: 'Blurred cover' },
  songNext: { name: 'Next song', key: 'KeyK', about: 'On the controller: the cross to the right.' },
  songPrev: { name: 'Previous song', key: 'KeyJ', about: 'On the controller: the cross to the left.' },
  songPlay: { name: 'Pause or play', key: 'KeyI', about: 'On the controller: Y.' }
} : {}

export function song(game, set) {
  if (!plus) return
  const NB = { now: null, rev: 0, G: {}, riding: () => game.riding }
  looks(NB)

  const three = game.three
  const picture = new three.CanvasTexture(NB.canvas)
  picture.colorSpace = ''
  picture.anisotropy = 4
  let sheet = null

  // the game draws its map into a scene of its own; the song is one more sheet on top in there
  function sheetFor(map) {
    sheet = new three.Mesh(new three.PlaneGeometry(2, 2), new three.ShaderMaterial({
      uniforms: { t: { value: picture }, night: map.u.night },
      transparent: true, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform float night; void main() { vec4 c = texture2D(t, v); gl_FragColor = vec4(pow(c.rgb / max(c.a, 0.01), vec3(2.2)) * mix(1.0, 0.55, night), c.a); }'
    }))
    sheet.frustumCulled = false
    sheet.renderOrder = 1000
    map.sc.add(sheet)
  }

  game.change('main.phoneM.draw', () => function (...a) {
    if (!sheet) sheetFor(this)
    sheet.visible = !!NB.shown
    if (NB.dirty) {
      NB.dirty = false
      picture.needsUpdate = true
      this.key = '' // the map alone may not have changed
    }
    return Object.getPrototypeOf(this).draw.apply(this, a)
  })

  let cover = ''
  plus.onSong(x => {
    NB.now = x
    if (x && x.cover !== undefined && x.cover !== cover) {
      const mine = cover = x.cover
      NB.setCover(null)
      if (mine) {
        const i = new Image()
        i.onload = () => { if (mine === cover) { NB.setCover(i); NB.paint() } }
        i.src = mine
      }
    }
    NB.paint()
  })

  // ---- the look, painted anew when a setting changes; and the buttons
  let chosen = ''
  const held = {}
  const BUTTONS = { 15: 'next', 14: 'prev', 3: 'play' }
  game.on('before', () => {
    const wish = [set.songLook, set.songColour, set.songBack].join()
    if (wish !== chosen) {
      chosen = wish
      NB.G = { nbPhLay: LAYOUTS[set.songLook], nbPhCol: COLOURS[set.songColour], nbPhBack: BACKS[set.songBack] }
      NB.paint()
    }
    for (const n in BUTTONS) {
      const down = !!game.keys.pad(+n)
      if (down && !held[n] && NB.now && game.riding) plus.press(BUTTONS[n])
      held[n] = down
    }
  })
  game.on('key', code => {
    if (!NB.now) return
    if (code === set.songNext) plus.press('next')
    else if (code === set.songPrev) plus.press('prev')
    else if (code === set.songPlay) plus.press('play')
  })
  return { tint: NB.tint }
}
