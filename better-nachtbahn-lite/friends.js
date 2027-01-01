// Friends on the road, with the big Better Nachtbahn. The connection is made outside of the game (F8, Friends); in here arrive only names and places.
// Without it this file does nothing.
import { figures } from './figure.js'
export { friends, friendSettings }

const plus = window.nbplus
const on = !!(plus && plus.onFriends)
const COLOURS = ['#ff7a45', '#4fb3ff', '#7ddc6a', '#ffd84a']
const RIDES = 1, BRAKES = 2

const friendSettings = on ? {
  friendNames: { name: 'Names of friends', switch: true, value: true, about: 'Over the bikes of friends and in the corner. A ride with friends starts with F8, Friends.' },
  friendGo: { name: 'Go to a friend', key: 'KeyX', about: 'Puts you on the road close behind the next friend.' }
} : {}

function friends(game, set) {
  if (!on) return
  const three = game.three
  const { outside, tilt } = figures(game)
  const state = game.get('main.S')
  const list = new Map()
  let online = false
  let sent = 0
  let met = true
  const tags = []

  const now = () => performance.now()
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x))

  // [number, name, [way, side, speed, speed to the side, lean, flags, wheelie], how old in ms]
  plus.onFriends(news => {
    if (!online && news) met = false
    online = !!news
    const here = new Set()
    for (const [id, name, x, age] of news || []) {
      here.add(id)
      let f = list.get(id)
      if (!f) list.set(id, f = { id, name, shown: false, at: -1e9, s: 0, u: 0, lean: 0, lift: 0 })
      if (x && now() - age > f.at) { f.x = x; f.at = now() - age }
    }
    for (const [id, f] of list) if (!here.has(id)) { if (f.body) f.body.remove(); list.delete(id) }
    if (!online) for (let i = 0; i < 3; i++) { game.screen.text('friend' + i, ''); label(null, i) }
  })

  function body(f) {
    f.lying = new three.Group()
    f.lying.add(outside({ colour: COLOURS[f.id - 1] }))
    const place = new three.Group()
    place.add(f.lying)
    return f.body = game.road.put(place, { way: f.s, side: f.u, height: 0 })
  }

  // carried on from the last news to this moment, and eased so that late news does not jerk
  function move(f, dt) {
    const old = (now() - f.at) / 1000
    const rides = !!f.x && old < 4 && !!(f.x[5] & RIDES)
    if (rides) {
      const [way, side, v, vu, lean, , lift = 0] = f.x
      const s = way + v * Math.min(old, 0.6)
      const u = side + vu * Math.min(old, 0.15)
      if (!f.shown || Math.abs(s - f.s) > 40) Object.assign(f, { s, u, lean, lift })
      else {
        const k = 1 - Math.exp(-dt * 8)
        f.s += v * dt
        f.s += (s - f.s) * k
        f.u += (u - f.u) * k
        f.lean += (lean - f.lean) * k
        f.lift += (lift - f.lift) * k
      }
    }
    f.shown = rides
    if (!rides && !f.body) return
    const b = f.body || body(f)
    b.shown = rides
    b.way = f.s
    b.side = f.u
    if (!rides) return
    b.turn = -Math.atan2(f.x[3], Math.max(f.x[2], 5)) * 57.3
    tilt(f.lying, f.lean, f.lift)
  }

  // the name on the screen, over the head of the rider
  const head = new three.Vector3()
  function label(f, i) {
    let words = ''
    const far = f && f.shown ? f.s - game.bike.way : -1
    if (set.friendNames && far > 1 && far < 500 && game.riding) {
      f.body && f.lying.getWorldPosition(head)
      head.y += 1.9
      head.project(game.camera)
      if (head.z < 1 && Math.abs(head.x) < 0.97 && Math.abs(head.y) < 0.95) words = f.name
    }
    if (!words && !tags[i]) return
    tags[i] = words
    game.screen.text('name' + i, words, words ? { x: Math.round((head.x + 1) * 5000) / 100, y: Math.round((1 - head.y) * 5000) / 100 - 3, size: Math.round(clamp(30 - far / 12, 15, 28)), color: COLOURS[f.id - 1] } : undefined)
  }

  const riding = () => [...list.values()].filter(f => f.shown)

  function goTo(f) {
    const lane = 3.75
    game.bike.way = Math.max(60, f.s - 22)
    game.bike.side = clamp(f.u > lane ? f.u - 2.4 : f.u + 2.4, 1.2, 9)
    game.bike.speed = clamp(f.x[2], 14, 70)
    game.traffic.clear(60, 60)
  }

  game.on('start', () => { met = false })

  game.on('before', dt => {
    if (!online) return
    for (const f of list.values()) move(f, Math.min(dt, 0.1))
    // both start somewhere on an endless road: once per ride the one with the lower number stays and the other comes over
    if (!met && game.riding && !game.mode && riding().length) {
      met = true
      const f = riding().sort((a, b) => a.id - b.id)[0]
      if (Math.abs(f.s - game.bike.way) > 300 && (f.id === 1 || f.s > game.bike.way)) goTo(f)
    }
  })

  // when the camera stands where it will be drawn from
  game.on('camera', () => {
    const all = [...list.values()]
    if (!online) return
    game.camera.updateMatrixWorld() // it may just have been tilted
    for (let i = 0; i < 3; i++) label(all[i], i)
  })

  const metres = d => Math.abs(d) < 8 ? 'beside you' : (d > 0 ? '+' : '-') + (Math.abs(d) < 995 ? Math.round(Math.abs(d) / 5) * 5 + ' m' : (Math.abs(d) / 1000).toFixed(1) + ' km')

  // where I am goes out 20 times a second, also in a pause, so that friends see the bike leave the road
  setInterval(() => {
    if (!online) return
    const bike = game.bike
    const turn = bike.turn / 57.3
    const flags = (game.riding && !bike.fallen ? RIDES : 0) | (bike.brake > 0.1 ? BRAKES : 0)
    plus.me([bike.way, clamp(bike.side, -60, 60), clamp(bike.speed, 0, 400), clamp(bike.speed * Math.sin(turn), -60, 60), clamp(bike.lean / 57.3, -2, 2), flags,
      ...(plus.wheelies && state.lift > 0 ? [Math.min(1.6, state.lift)] : [])])
    if (now() - sent < 300) return
    sent = now()
    const all = [...list.values()]
    for (let i = 0; i < 3; i++) {
      const f = all[i]
      game.screen.text('friend' + i, f && set.friendNames && game.riding ? f.name + '  ' + (f.shown ? metres(f.s - bike.way) : 'not riding') : '', { x: 88, y: 10 + i * 4, size: 20, color: f ? COLOURS[f.id - 1] : '#ffffff' })
    }
  }, 50)

  game.on('key', code => {
    if (code !== set.friendGo || !online || !game.riding || game.mode) return
    const near = riding().sort((a, b) => Math.abs(a.s - game.bike.way) - Math.abs(b.s - game.bike.way))[0]
    if (near) goTo(near)
  })
}
