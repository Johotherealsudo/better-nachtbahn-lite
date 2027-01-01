// Replay: the last two minutes of a free ride are remembered, with every car on the road. The key plays them from cameras
// beside the road and from the saddle, with slow motion at close passes and falls. Afterwards the ride waits in the pause menu.
import { clothesOf } from './outfits.js'
export { replay }

const KEEP = 120        // seconds
const STEP = 1 / 30
const N = 8             // numbers per car: slot, look, road ahead of the rider, side, speed, side speed, blinker, brake
const LOOK = ['kind', 'body', 'hl', 'hw', 'col', 'car', 'look', 'dark']
const OWN = ['s', 'u', 'v', 'vu', 'lean', 'rpm', 'thr', 'brk', 'steer', 'lift', 'wp', 'tuck', 'head']

// s: along the road from the bike, h: height, x: to the side, look: the point it looks at, lag: how closely it follows, blur: how much
const SHOTS = [
  { n: 'Behind', s: -4.6, h: 1.5, x: 0.35, look: 9, lh: 0.95, lag: 6, fov: 58, blur: 0.8 },
  { n: 'Low', s: -3, h: 0.5, x: 0.9, look: 5, lh: 0.95, lag: 9, fov: 66, blur: 0.7 },
  { n: 'Front', s: 4.8, h: 0.8, x: -0.8, look: -6, lh: 0.95, lag: 5, fov: 50, blur: 0.7 },
  { n: 'Side', s: 0.9, h: 0.8, x: 2.9, look: 0, lh: 0.8, lag: 8, fov: 54, blur: 0.35 },
  { n: 'Drone', s: -10, h: 5, x: 0, look: 7, lh: 0.6, lag: 3, fov: 56, blur: 0.9 },
  { n: 'Roadside', stand: true, h: 1.2, lh: 0.8, lag: 9, blur: 0.12 },
  { n: 'First person', saddle: true, s: 0, h: 1.2, x: 0, look: 9, lh: 1, lag: 9, fov: 0, blur: 1 }
]
const TURN = [5, 1, 6, 3, 0, 2, 4]          // the order when the film cuts by itself
const SPEEDS = [0, 1, 0.5, 0.25, 0.1]       // 0: by itself
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const mix = (a, b, k) => a + (b - a) * k

// others: the computer riders { list, show }
function replay(game, mod, set, others) {
  const get = name => game.get(name)
  const S = get('main.S')
  const G = get('main.G_')
  const traffic = get('main.traffic')
  const lanes = s => game.road.lanes(s)
  const placeOf = (s, u, h) => get('road.place')(s, u, h)

  // ---- remembering
  let film = []
  let looks = []
  let clock = 0
  let due = 0
  const number = new Map()      // the look of the car in a slot, as its number in looks
  function lookOf(slot, car) {
    let i = number.get(slot)
    if (i === undefined || LOOK.some(k => looks[i][k] !== car[k])) {
      i = looks.push(Object.fromEntries(LOOK.map(k => [k, car[k]]))) - 1
      number.set(slot, i)
    }
    return i
  }
  function forget() {
    film = []
    looks = []
    number.clear()
    clock = due = 0
  }
  function note() {
    const me = get('main.ego')()
    const down = G.mode === 'crash'
    const was = film.at(-1)
    const cars = []
    const lists = [traffic.list, traffic.opp]
    lists.forEach((list, far) => list.forEach((c, i) => {
      const d = c.s - me.s
      if (!c.on || d < -160 || d > 700) return
      const slot = far * 1000 + i
      cars.push(slot, lookOf(slot, c), d, c.u, c.v, c.vu || 0, c.blink || 0, c.brk > 0 ? 1 : 0)
    }))
    film.push({
      t: clock, s: me.s, u: me.u, v: Math.min(me.v, 130),
      vu: down ? 0 : S.v * Math.sin(S.psi || 0),
      // the game shows a fall from the saddle only; from outside the bike lies down on its side
      lean: down && was ? mix(was.lean, 1.35 * (Math.sign(was.lean) || 1), 0.2) : S.lean,
      rpm: S.rpm, gear: S.gear, thr: S.thr, brk: S.brk, steer: S.steer || 0, lift: S.lift || 0, wp: S.wp || 0,
      tuck: S.tuck || 0, head: S.head || 0, down,
      cut: !was || Math.abs(me.s - was.s) > 25,
      cars: Float32Array.from(cars),
      riders: others.list.map(r => r.on ? [r.s, r.u, r.v, r.vu, r.lean] : null)
    })
    if (film[0].t < clock - KEEP - 5) film.splice(0, film.findIndex(f => f.t >= clock - KEEP))
  }

  // ---- close passes at speed and falls, for the slow motion. They lie at least four seconds apart
  function highlights() {
    const all = []
    film.forEach((f, i) => {
      if (f.down && i && !film[i - 1].down) all.push({ t: f.t, q: 9, crash: true })
      if (f.down || f.v < 22) return
      for (let j = 0; j < f.cars.length; j += N) {
        const c = f.cars
        const look = looks[c[j + 1]]
        const gap = Math.abs(c[j + 3] - f.u) - look.hw - 0.35
        if (Math.abs(c[j + 2]) < look.hl && gap < 1.1 && f.v - (c[j] < 1000 ? c[j + 4] : -c[j + 4]) > 9) all.push({ t: f.t, q: 2 - gap })
      }
    })
    const out = []
    for (const x of all.sort((a, b) => b.q - a.q)) if (out.every(o => Math.abs(o.t - x.t) > 4)) out.push(x)
    return out
  }
  // how fast the film runs by itself: 1, or down to a quarter round a highlight
  function auto(t) {
    let k = 1
    for (const m of marks) {
      const d = m.t + (m.crash ? 0.35 : 0.05) - t
      const near = clamp((Math.abs(d) - 0.35) / 0.45, 0, 1)
      k = Math.min(k, 0.25 + 0.75 * near * near * (3 - 2 * near))
    }
    return k
  }

  // ---- the film
  let on = false
  let marks = []
  let at = 0
  let rate = 1
  let speed = 0
  let paused = false
  let shot = 0
  let cuts = true               // the film changes the camera by itself
  let since = 0
  let saved = null
  let seen = null
  let lastS = 0
  const rider = {}
  const cam = { fresh: true }
  // from the saddle a fall is not worth seeing: then the camera steps out behind the bike
  const view = () => SHOTS[shot].saddle && rider.down ? SHOTS[0] : SHOTS[shot]

  function find(t) {
    let a = 0
    let b = film.length - 1
    while (a < b) {
      const m = (a + b + 1) >> 1
      if (film[m].t <= t) a = m
      else b = m - 1
    }
    return a
  }
  // nothing of the picture before is mixed into the next one
  function cut() {
    game.set('main.havePrev', false)
    get('main.motion').n = 0
  }
  function jump(s) {
    const road = get('main.roadM')
    for (let i = 0; i < 20; i++) road.update(s, placeOf(s, S.u, 1.05))
    cut()
  }

  // everything on the road as it was at the moment `at`
  function put(dt) {
    const i = find(at)
    const a = film[i]
    const b = film[i + 1] && !film[i + 1].cut ? film[i + 1] : a
    const k = b === a ? 0 : clamp((at - a.t) / Math.max(b.t - a.t, 1e-3), 0, 1)
    rider.down = a.down
    for (const key of OWN) rider[key] = mix(a[key], b[key], k)
    rider.gear = a.gear
    // in the picture all speeds shrink together, or things would smear against each other
    rider.slow = view().saddle ? 1 : view().blur * (rate || 0.05)
    const next = new Map()
    for (let j = 0; j < b.cars.length; j += N) next.set(b.cars[j], j)
    const there = new Set()
    for (let j = 0; j < a.cars.length; j += N) {
      const x = a.cars
      const y = b.cars
      const far = x[j] >= 1000
      const list = far ? traffic.opp : traffic.list
      const slot = x[j] % 1000
      while (list.length <= slot) list.push({ ...traffic.blank(list.length), lane: list.length % 3 })
      const c = list[slot]
      const q = next.get(x[j])
      const s = a.s + x[j + 2]
      const same = q !== undefined && y[q + 1] === x[j + 1] && Math.abs(b.s + y[q + 2] - s) < 20
      const look = looks[x[j + 1]]
      if (c.look !== look.look || c.col !== look.col || !c.on) Object.assign(c, look, { rl: undefined, rough: undefined })
      c.on = true
      c.s = same ? mix(s, b.s + y[q + 2], k) : s
      c.u = same ? mix(x[j + 3], y[q + 3], k) : x[j + 3]
      c.v = x[j + 4] * rider.slow
      c.vu = x[j + 5] * rider.slow
      c.blink = x[j + 6]
      c.brk = x[j + 7] ? 0.3 : 0
      c.age = 9
      there.add(c)
      if (dt > 0) traffic.sway(c, dt, far)
    }
    for (const c of [...traffic.list, ...traffic.opp]) if (!there.has(c)) { c.on = false; c.s = -1e4 }
    others.list.forEach((r, n) => {
      const x = a.riders[n]
      const y = b.riders[n]
      r.on = !!x
      if (x) [r.s, r.u, r.v, r.vu, r.lean] = y && Math.abs(y[0] - x[0]) < 20 ? x.map((v, i) => mix(v, y[i], k)) : x
      others.show(r, rider.slow)
    })
    const far = Math.abs(rider.s - lastS)
    if (far > 25) cam.fresh = true
    if (far > 150) jump(Math.max(20, rider.s - 20))
    lastS = rider.s
  }

  function change(n) {
    shot = n
    since = 0
    cam.fresh = true
  }
  // the camera follows with a little delay and goes round cars, never through them
  function move(dt) {
    since += dt
    if (cuts && !paused && since > 4.7) {
      // by night the bike is black from the front and from the side
      const list = game.world.time === 'night' ? TURN.filter(i => i !== 2 && i !== 3) : TURN
      change(list[(list.indexOf(shot) + 1) % list.length])
    }
    const now = view()
    if (now !== seen) cam.fresh = true
    seen = now
    if (cam.fresh) {
      cut()
      cam.u = rider.u
      cam.x = cam.stand = null
    }
    const b = rider
    if (now.stand) {
      if (cam.stand === null || b.s - cam.stand > 14 + b.v * 1.1 || cam.stand - b.s > 60 + b.v * 3) cam.stand = b.s + 18 + b.v * 1.3
      Object.assign(cam, { s: cam.stand, y: 3.75 * lanes(cam.stand) + 1.1, h: now.h, tu: b.u, ts: b.s, th: now.lh, fresh: false })
      return
    }
    cam.u += (b.u - cam.u) * (cam.fresh ? 1 : 1 - Math.exp(-dt * now.lag))
    const side = now.n === 'Side'
    let x = now.x
    let up = now.h
    if (side && b.u + x > 3.75 * lanes(b.s) + 0.8) x = -x
    const block = x => traffic.list.find(o => o.on && Math.abs(o.s - b.s - now.s) < o.hl + 3 && Math.abs(cam.u + x - o.u) < o.hw + 0.55)
    const car = block(x)
    if (car && side && !block(-x)) x = -x
    else if (car && !side && !block(b.u - cam.u)) x = b.u - cam.u
    else if (car) up = Math.max(up, car.hl > 5 ? 4.6 : 2.7)
    cam.x = cam.x === null ? x : mix(cam.x, x, 1 - Math.exp(-dt * 7))
    cam.h = cam.fresh ? up : mix(cam.h, up, 1 - Math.exp(-dt * 6))
    Object.assign(cam, { s: b.s + now.s, y: cam.u + cam.x, tu: side ? b.u : cam.u * 0.4 + b.u * 0.6, ts: b.s + now.look, th: now.lh, fresh: false })
  }

  // ---- the bike as others see it
  let body = null
  let made = ''
  function show(yes) {
    // made anew when the bike or the clothes are others than last time
    const look = yes && { ...others.mine(), clothes: clothesOf(set) }
    if (yes && JSON.stringify(look) !== made) {
      if (body) body.road.remove()
      body = others.figure(look)
      made = JSON.stringify(look)
    }
    if (!body) return
    body.road.shown = yes
    if (!yes) return
    body.road.way = rider.s
    body.road.side = rider.u
    body.road.turn = -Math.atan2(rider.vu, Math.max(rider.v, 5)) * 57.3
    others.tilt(body.lean, rider.lean, rider.lift)
    body.speed(rider.v * rider.slow)
  }

  // ---- one step of the game while the film runs: the own bike only marks where the road has to be drawn
  function step(dt) {
    rate = paused ? 0 : SPEEDS[speed] || auto(at)
    const end = film.at(-1).t
    at = Math.min(end, at + dt * rate)
    if (at >= end) paused = true
    put(dt * rate)
    move(dt)
    const r = rider
    const saddle = !!view().saddle
    Object.assign(S, saddle
      ? { s: r.s, u: r.u, lean: r.lean, psi: Math.atan2(r.vu, Math.max(8, r.v)), lift: r.lift, wp: r.wp, tuck: r.tuck, head: r.head, brk: r.brk, steer: r.steer, v: r.v * (rate || 0.001) }
      : { s: Math.max(20, Math.min(r.s, cam.s) - 18), u: 5.6, lean: 0, psi: 0, lift: 0, wp: 0, brk: 0, steer: 0, v: r.v * r.slow })
    const quiet = paused || r.down
    Object.assign(S, {
      time: saved.S.time + at - film[0].t, cut: 0, lim: 0, gear: r.gear,
      rpm: quiet ? 0.1 : r.rpm * (rate < 1 ? rate ** 0.6 : 1), thr: quiet ? 0 : r.thr
    })
    G.fade = Math.min(1, G.fade + dt / 0.3)
    show(!saddle)
    const bike = get('main.bike')
    const glass = get('main.gBike')
    if (bike.visible !== saddle) {
      bike.visible = glass.visible = saddle
      game.tune({ bike: saddle })
    }
  }
  // not main.step and not main.eyeH below: the game's own mod functions sit there, and it would warn of two that change the same thing
  game.change('main.rideStep', old => dt => {
    if (!on) return old(dt)
    if (G.mode === 'ride') step(dt)
  })

  // ---- the eye of the picture: the game asks for the angles first, then for the place of the bike at the height of the eyes
  let eye = null
  game.change('main.rideAngles', old => (...a) => {
    eye = null
    if (!on || a[2] || view().saddle) return old(...a)
    const now = view()
    const p = placeOf(Math.max(3, cam.s), cam.y, cam.h)
    const l = placeOf(Math.max(1, cam.ts), cam.tu, cam.th)
    const [x, y, z] = [l.x - p.x, l.y - p.y, l.z - p.z]
    eye = p
    // the game takes the way of the road off again, so it is added here
    return [
      Math.atan2(y, Math.hypot(x, z)),
      Math.atan2(-x, -z) + placeOf(S.s, 0).h,
      now.stand || now.n === 'Side' ? 0 : -rider.lean * (now.s > 0 ? -0.1 : 0.16)
    ]
  })
  game.change('road.place', old => (...a) => {
    if (!eye || a.length < 3 || a[0] !== S.s || a[1] !== S.u) return old(...a)
    const p = eye
    eye = null
    return p
  })
  // the headlight sits on the bike of the film, not on the camera
  game.change('main.headlight', old => (...a) => {
    old(...a)
    if (!on || view().saddle) return
    const l = placeOf(Math.max(1, rider.s + 0.7), rider.u, 0.8)
    get('main.HL').p.set(l.x - G.eye.x, l.y - G.eye.y, l.z - G.eye.z)
  })

  // ---- the bar at the bottom
  const layer = game.screen.layer()
  layer.hidden = true
  layer.innerHTML = `<style>
.bnbar{position:absolute;left:0;right:0;bottom:0;padding:46px 4vw 20px;background:linear-gradient(transparent,#05070ae0);color:#dfe6ec;font:17px Bahnschrift,"Segoe UI",sans-serif}
.bnbar .line{position:relative;height:4px;background:#ffffff38}
.bnbar .done{position:absolute;height:4px;background:#e0452f}
.bnbar .line i{position:absolute;top:-3px;width:3px;height:10px;background:#ffd84a}
.bnbar .row{display:flex;gap:26px;margin-top:14px}
.bnbar .keys{margin-left:auto;color:#a9b6c1;font-size:15px}
</style><div class="bnbar"><div class="line"><div class="done"></div></div><div class="row"><b class="time"></b><span class="cam"></span><span class="speed"></span>
<span class="keys">Space pause &nbsp; ← → 5 s &nbsp; ↑ ↓ speed &nbsp; Tab, 1–7 camera &nbsp; C cuts &nbsp; H hide &nbsp; Esc back</span></div></div>`
  const part = name => layer.querySelector('.' + name)
  const minutes = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
  let drawn = ''
  function bar() {
    const from = film[0].t
    const length = Math.max(film.at(-1).t - from, 0.1)
    part('done').style.width = (at - from) / length * 100 + '%'
    const text = [
      minutes(at - from) + ' / ' + minutes(length),
      SHOTS[shot].n + (cuts ? ', changes by itself' : ''),
      paused ? (at >= film.at(-1).t ? 'The end, Space plays it again' : 'Paused') : speed ? 'Speed ' + SPEEDS[speed] * 100 + '%' : rate < 0.95 ? 'Slow motion' : 'Speed by itself'
    ]
    if (text.join() === drawn) return
    drawn = text.join()
    ;['time', 'cam', 'speed'].forEach((name, i) => { part(name).textContent = text[i] })
  }
  function flags() {
    const line = part('line')
    for (const i of line.querySelectorAll('i')) i.remove()
    for (const m of marks) {
      const i = document.createElement('i')
      i.style.left = (m.t - film[0].t) / Math.max(film.at(-1).t - film[0].t, 0.1) * 100 + '%'
      line.append(i)
    }
  }
  const hud = yes => { for (const id of ['hud', 'pop']) document.getElementById(id)?.style.setProperty('visibility', yes ? '' : 'hidden') }

  // ---- begin and end
  const plain = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v === null || typeof v !== 'object'))
  const ready = () => film.length > 90 && !on && !G.trial && !game.mode
  function open() {
    if (!ready() || !['ride', 'pause'].includes(G.mode)) return false
    if (G.mode === 'pause') get('main.ui').act('resume')
    saved = {
      S: plain(S),
      list: traffic.list.map(c => ({ ...c })),
      opp: traffic.opp.map(c => ({ ...c })),
      riders: others.list.map(plain)
    }
    on = true
    marks = highlights()
    at = film[0].t
    lastS = film[0].s
    speed = 0
    paused = false
    cuts = true
    drawn = ''
    change(TURN[0])
    layer.hidden = false
    layer.style.opacity = ''
    hud(false)
    flags()
    put(0)
    move(0)
    jump(Math.max(20, rider.s - 20))
    return true
  }
  // back: the ride goes on where it was. Otherwise the ride itself has ended
  function close(back = true) {
    if (!on) return
    on = false
    eye = null
    layer.hidden = true
    hud(true)
    show(false)
    get('main.bike').visible = get('main.gBike').visible = true
    game.tune({ bike: true })
    for (const [now, was] of [[traffic.list, saved.list], [traffic.opp, saved.opp]]) {
      now.length = Math.min(now.length, was.length)
      now.forEach((c, i) => Object.assign(c, was[i]))
    }
    others.list.forEach((r, i) => { Object.assign(r, saved.riders[i]); others.show(r) })
    if (back) {
      Object.assign(S, saved.S)
      jump(S.s)
      get('main.pause')()
    }
    saved = null
  }

  function seek(t) {
    at = clamp(t, film[0].t, film.at(-1).t)
    cam.fresh = true
  }
  function camera(n) {
    cuts = false
    change(n)
  }
  const DO = {
    Space() {
      if (at >= film.at(-1).t) seek(film[0].t)
      paused = !paused
    },
    ArrowLeft: () => seek(at - 5),
    ArrowRight: () => seek(at + 5),
    ArrowUp: () => { speed = Math.max(0, speed - 1) },
    ArrowDown: () => { speed = Math.min(SPEEDS.length - 1, speed + 1) },
    Tab: () => camera((shot + 1) % SHOTS.length),
    KeyC() {
      cuts = !cuts
      since = 0
    },
    KeyH: () => { layer.style.opacity = layer.style.opacity === '0' ? '' : '0' },
    Escape: () => close()
  }
  // the film has the keys for itself; function keys stay with the game
  function key(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (!on) {
      if (e.code !== set.replay || e.repeat || game.mode || e.target?.closest?.('input,textarea')) return
      if (G.mode !== 'ride' && !(G.mode === 'pause' && get('main.ui').page === 'pause')) return
      if (!open()) game.screen.say('No replay yet: ride for a few seconds first')
      e.preventDefault()
      e.stopImmediatePropagation()
      return
    }
    if (G.mode !== 'ride' || /^F\d/.test(e.code)) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (e.repeat && !/^Arrow(Left|Right)/.test(e.code)) return
    const n = /^Digit([1-7])$/.exec(e.code)
    if (n) camera(n[1] - 1)
    else if (e.code === set.replay) close()
    else DO[e.code]?.()
  }
  window.addEventListener('keydown', key, true)
  mod.onOff(() => {
    window.removeEventListener('keydown', key, true)
    close()
  })

  game.on('before', dt => {
    if (on) {
      layer.hidden = G.mode !== 'ride'
      return bar()
    }
    if (G.trial || game.mode) return film.length ? forget() : undefined
    if (G.mode !== 'ride' && G.mode !== 'crash') return
    clock += Math.min(dt, 0.1)
    if (clock < due) return
    due = Math.max(due + STEP, clock - STEP)
    note()
  })
  game.on('menu', () => { close(false); forget() })

  return {
    get on() { return on },
    // the camera at the roadside zooms in on a bike far away and opens as it comes past. 0: as from the saddle
    fov: () => !on ? 0 : view().stand ? clamp(320 / Math.max(Math.abs(cam.stand - rider.s), 4), 24, 62) : view().fov,
    get saddle() { return on && !!view().saddle },
    open, close, seek, camera, state: () => ({ at, rate, paused, shot, frames: film.length, marks: marks.length, rider: { ...rider } })
  }
}
