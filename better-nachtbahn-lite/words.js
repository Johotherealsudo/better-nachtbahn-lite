import { lyrics } from './lyrics.js'
import { gothic } from './gothic.js'

// Lyrics on the road. The words come from the big Better Nachtbahn, as the song does: a mod has no internet.
// They are switched on there (F8, Lyrics). Without the big mod this file does nothing.
const plus = window.nbplus && window.nbplus.onWords ? window.nbplus : null
const NB = { G: { nbLyr: 'off' }, now: null, gothic }
lyrics(NB)

// from the names in the menu back to the short ones
const ids = list => Object.fromEntries(Object.entries(list).map(([id, x]) => [x.name || x, id]))
const LOOKS = { 'Off': 'off', ...ids(NB.lyr.LOOK) }
const MOVES = ids(NB.lyr.MOVE)
const PLACES = ids(NB.lyr.PLACE)

export const wordSettings = plus ? {
  words: { name: 'Lyrics on the road', choice: Object.keys(LOOKS), value: 'Gothic', about: 'The words of your song over the road. Switch them on in F8, Lyrics.' },
  wordsMove: { name: 'Lyrics: movement', choice: Object.keys(MOVES), value: 'Fold and burst' },
  wordsPlace: { name: 'Lyrics: place', choice: Object.keys(PLACES), value: 'Two columns' },
  wordsSize: { name: 'Lyrics: size', slider: [50, 150, 5], value: 100, unit: '%' },
  wordsTime: { name: 'Lyrics: timing', slider: [-3, 3, 0.1], value: 0, unit: 's', about: 'To the right the words come earlier, to the left later.' }
} : {}

export function words(game, set, film, tint) {
  if (!plus) return
  NB.Texture = game.three.CanvasTexture
  NB.riding = () => game.riding
  NB.tint = tint

  let news = null
  const mine = s => news && news.title === s.title && news.artist === s.artist
  NB.askWords = s => (!mine(s) ? { state: 'asking' } : news.text ? { text: news.text } : { state: news.state })
  plus.onSong(s => {
    NB.now = s
    NB.nowAt = performance.now()
  })
  plus.onWords(x => {
    news = x
    // new times for the song that plays already: the words on the road stay
    if (x && x.text && NB.lyr.list.length) NB.lyr.swap(x)
    else NB.lyr.again()
  })

  const at = (way, side) => game.get('road.place')(way, side, 0)
  let camera = null
  game.on('before', () => {
    Object.assign(NB.G, {
      nbLyr: LOOKS[set.words],
      nbLyrM: MOVES[set.wordsMove],
      nbLyrP: PLACES[set.wordsPlace],
      nbLyrS: set.wordsSize / 100,
      nbLyrT: set.wordsTime
    })
  })
  // right before a picture is drawn, with the camera it is drawn with
  function begin(c) {
    camera = c
    NB.lyr.frame(game.get('main.G_').eye, { s: game.bike.way, u: game.bike.side }, film.on)
  }
  // the game asks for the glow of bright places when the motion blur is done: the words belong in between
  game.change('main.post.pass', old => function (material, target) {
    if (camera && material === this.mBright) {
      const c = camera
      camera = null
      const done = material.uniforms.t.value
      NB.lyr.draw(this, this.blur.texture === done ? this.blur : this.blurA, c, at)
    }
    return old.call(this, material, target)
  })
  return { begin }
}
