// Computer riders: up to three of them, around you in a free ride, and against you in the game mode "Race".
// Each one looks five seconds ahead along every way past the cars and takes the best. They never touch the traffic
// and you cannot fall because of them.
export { riders, levelNames }

const LEVELS = {
  Easy: { top: 52, pull: 0.78, bend: 7, split: false },
  Normal: { top: 63, pull: 0.9, bend: 9, split: true },
  Hard: { top: 74, pull: 1, bend: 11, split: true },
  Insane: { top: 81, pull: 1, bend: 13, split: true, hand: 17, side: 8.5, nerve: 24, eyes: 80 }
}
const levelNames = Object.keys(LEVELS)

const LOOKS = [['Nova', '#c21a1a'], ['Kilo', '#1f55d6'], ['Juna', '#a8e82c']]
const LANE = 3.75
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
// metres per second squared at full throttle, measured on the player's own bike
const pullAt = v => Math.min(9, 351 / Math.max(v, 1) - 0.000607 * v * v)

// s: metres along the road, u: metres from the left edge, v: speed, vu: speed to the side
class Rider {
  constructor(number, name, colour) {
    Object.assign(this, { name, colour, on: false, s: 0, u: 0, v: 0, vu: 0, lean: 0, want: LANE / 2, think: 0, age: 0, since: -9, way: 0 })
    this.skill = 1.03 - number * 0.05 + Math.random() * 0.02      // never two alike
    this.late = 0.15 + Math.random() * 0.35                       // seconds until it sees the green light
  }

  put(s, u, v) {
    Object.assign(this, { on: true, s, u, v, vu: 0, lean: 0, want: u, think: 0, plan: null, age: 0, since: -9, way: 0 })
  }

  // how fast lane u is over the next stretch, and 0 when something is right beside
  free(u, cars, eyes = 280) {
    let k = 1e3
    for (const c of cars) {
      if (!c.on || Math.abs(c.u - u) > c.hw + 0.7) continue
      const d = c.s - this.s
      if (Math.abs(d) < c.hl + 3) return 0
      if (d > 0 && d < eyes) k = Math.min(k, c.v + d * 0.12)
    }
    return k
  }
  // the side of the road where c will be in t seconds: cars and computer riders say where they go
  side(c, t) {
    return c.to === undefined ? c.u + c.vu * Math.min(t, 2) : c.u + clamp(c.to - c.u, -c.k * t, c.k * t)
  }
  // the hands and the throttle for one moment. x: the bike { s, u, v, vu }, p: the plan, near: what is around it, t: seconds ahead of now
  drive(x, p, goal, lv, near, t, dt) {
    let top = goal
    const lo = p.bold ? p.u : Math.min(x.u, p.u),
      hi = p.bold ? p.u : Math.max(x.u, p.u)
    for (const c of near) {
      const d = c.s + c.v * t - x.s,
        u = this.side(c, t),
        w = c.hw + 0.65
      if (d > 0 && u > lo - w && u < hi + w)
        top = Math.min(
          top,
          c.v + Math.sqrt((lv.nerve || 10) * this.skill ** 3 * Math.max(0, d - c.hl - 5)) - (d < c.hl + 5 ? 2 : 0),
        )
    }
    const a = p.stop
      ? -9
      : top < x.v
        ? Math.max(-9, (top - x.v) * 3)
        : Math.min(pullAt(x.v) * lv.pull * this.skill, (top - x.v) * 2)
    x.v = Math.max(0, x.v + a * dt)
    const m = Math.min(lv.side || 5.5, x.v * 0.14),
      g = p.bold || p.stop ? lv.hand || 9 : Math.min(lv.hand || 9, Math.max(3.5, x.v * 0.25)) /* calm hands in slow traffic */,
      side = clamp((p.u - x.u) * (lv.hand ? 2.2 : 1.3), -m, m)
    x.vu += clamp(side - x.vu, -g * dt, g * dt)
    x.u += x.vu * dt
    x.s += x.v * dt
    return a
  }
  // rides a plan ahead in thought: seconds until it would touch something, and where it gets to
  foresee(p, goal, lv, near) {
    const x = { s: this.s, u: this.u, v: this.v, vu: this.vu },
      dt = 0.1
    for (let t = 0; t < 5; t += dt) {
      this.drive(x, p, goal, lv, near, t, dt)
      for (const c of near)
        if (Math.abs(c.s + c.v * (t + dt) - x.s) < c.hl + 1.6) {
          const w = Math.abs(this.side(c, t + dt) - x.u)
          if (w < c.hw + 0.5 && (w < c.gap - 0.01 || !c.by)) return { t, s: x.s }
        } // too close already: any way that leads apart will do
    }
    return { t: 9, s: x.s }
  }
  // one step of the game. goal: the speed it would like, others: every other rider
  step(dt, goal, lv, cars, others, road) {
    goal = Math.min(goal, Math.sqrt(lv.bend / Math.max(1e-5, Math.abs(road.bend(this.s + this.v * 1.1) || 0))))
    const near = []
    for (const c of cars)
      if (c.on && c.s - this.s > -70 && c.s - this.s < 280) {
        const x = {
          s: c.s,
          u: c.u,
          v: c.v,
          vu: c.vu || 0,
          hl: c.hl,
          hw: c.hw,
          k: 1.7,
          to: c.lane === undefined ? undefined : LANE * (c.lane + 0.5),
        }
        near.push(x)
        if (c.next >= 0) near.push({ ...x, to: LANE * (c.next + 0.5) }); // a car that signals may go or stay
      }
    for (const r of others)
      if (r.on !== false && Math.abs(r.s - this.s) < 280)
        near.push({ s: r.s, u: r.u, v: r.v, vu: r.vu || 0, hl: 1.1, hw: 0.35, k: 3.5, to: r.plan?.u }); // the other bikes are in the way like cars
    this.age += dt
    if ((this.think -= dt) <= 0 || !this.plan) {
      for (const c of near) {
        c.gap = Math.abs(c.u - this.u)
        c.by = c.gap < c.hw + 0.5 && Math.abs(c.s - this.s) < c.hl + 1.6
      }
      this.think = 0.08 + Math.random() * 0.04
      const n = Math.max(
          1,
          Math.min(road.lanes(this.s), road.lanes(this.s + 100 + this.v), road.lanes(this.s + 100 + this.v * 4)),
        ),
        L = []
      for (let i = 0; i < n; i++) {
        L.push(LANE * (i + 0.5))
        if (i && lv.split) L.push(LANE * i)
      }
      // a rider who has just chosen a side does not change its mind at once
        const turnBack =
        45 * Math.max(0, 1 - (this.age - this.since) / 2.5)
      let best = -1e9
      const all = [{ u: this.u, stop: true }]
      for (const u of L) all.push({ u }, { u, bold: true }, { u, stop: true })
      all.push({ u: clamp(this.u, 1.2, LANE * n - 1.2) })
      for (const p of all) {
        const e = this.foresee(p, goal, lv, near)
        let q =
          e.t < 9
            ? e.t * 1e3 - 1e5
            : e.s -
              this.s +
              Math.min(
                goal,
                this.free(
                  p.u,
                  near.filter(c => c.s > this.s + c.hl + 3),
                  lv.eyes,
                ),
              ) *
                1.5 -
              Math.abs(p.u - this.u) -
              (p.u % LANE ? 0 : 3) -
              (p.u == this.want ? 0 : 4 + turnBack * (Math.sign(p.u - this.want) == this.way ? 0.3 : 1))
        if (q > best) {
          best = q
          this.plan = p
        }
      }
      if (Math.abs(this.plan.u - this.want) > 0.8) {
        this.way = Math.sign(this.plan.u - this.want)
        this.since = this.age
      }
      this.want = this.plan.u
    }
    const was = this.vu,
      a = this.drive(this, this.plan, goal, lv, near, 0, dt)
    for (const c of near) {
      // the last resort when a gap closes after all: brake harder than a rider could, and never into the side of a car
      const d = c.s - this.s,
        side = this.u - c.u,
        w = c.hw + 0.42,
        dv = this.v - c.v
      if (Math.abs(side + this.vu * 0.15) > w && Math.abs(side) > w) continue
      if (d > 0 && dv > 0 && d > c.hl) {
        const gap = d - c.hl - 1.3,
          need = (dv * dv) / 2 / Math.max(gap, 0.1)
        if (gap < 0.1) this.v = c.v
        else if (need > 8) this.v -= Math.min(need, 26) * dt
      } else if (Math.abs(d) < c.hl + 1.3 && side * this.vu < 0) {
        this.u -= this.vu * dt
        this.vu = 0
      }
    }
    this.lean +=
      (clamp(Math.atan((this.v * this.v * (road.bend(this.s) || 0) + (this.vu - was) / dt) / 9.81), -0.9, 0.9) - this.lean) *
      Math.min(1, dt * 5)
    this.braking = a < -1.5
  }
}

// a limb is a row of rings [x, y, z, width, height]: two more between each pair, on a soft curve
function soften(rings) {
  const all = rings.map(r => [r[0], r[1], r[2], r[3], r[4] ?? r[3]])
  const out = []
  for (let i = 0; i < all.length - 1; i++) {
    const [a, b, c, d] = [all[Math.max(0, i - 1)], all[i], all[i + 1], all[Math.min(all.length - 1, i + 2)]]
    for (const t of [0, 1 / 3, 2 / 3]) {
      out.push(b.map((v, k) => v + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * (v - c[k]) + d[k] - a[k])))))
    }
  }
  return [...out, all.at(-1)]
}

function riders(game, set) {
  const { Group } = game.three
  const list = LOOKS.map(([name, colour], number) => new Rider(number, name, colour))
  let race = null

  // a bike with a rider, smoother than the game builds it for its time trials
  function figure(colour) {
    const tube = game.get('trialview.tube')
    const lean = new Group()
    let bike
    try {
      game.set('trialview.tube', (rings, name, n) => tube(soften(rings), name, Math.max(20, n || 0)))
      bike = game.bike.outside({ colour, rider: true })
      lean.add(bike)
    } finally {
      game.set('trialview.tube', tube)
    }
    lean.traverse(mesh => { if (mesh.isMesh) mesh.material.side = 2 })
    const place = new Group()
    place.add(lean)
    // the numbers its light and its blur are made from: one set for the bike and the place it stands on
    const own = place.userData.own = bike.userData.own
    const road = game.road.put(place, { way: game.bike.way, side: 0, height: 0 })
    // told how fast it is, so that it does not smear like the road beside it
    const speed = v => {
      const mine = Math.max(1, game.bike.speed)
      if (own) own.move.value = Math.min(1, Math.max(0.05, Math.abs(mine - v) / mine))
    }
    return { road, lean, speed }
  }

  // the model is made when a rider is first needed
  function body(rider) {
    if (rider.body) return rider.body
    const made = figure(rider.colour)
    rider.lying = made.lean
    rider.speed = made.speed
    return rider.body = made.road
  }

  // slow: how much slower than in truth, for the blur in a replay
  function show(rider, slow = 1) {
    if (!rider.on && !rider.body) return
    const at = body(rider)
    at.shown = rider.on
    at.way = rider.s
    at.side = rider.u
    at.turn = -Math.atan2(rider.vu, Math.max(rider.v, 5)) * 57.3
    rider.lying.rotation.z = -rider.lean
    rider.speed(rider.v * slow)
  }

  // one step for everybody who rides. goal(rider, number) is the speed it would like
  function ride(dt, count, goal) {
    const bike = game.bike
    const me = { s: bike.way, u: bike.side, v: bike.speed, vu: 0 }
    const cars = game.traffic.cars
    list.forEach((rider, number) => {
      if (number >= count) rider.on = false
      else if (rider.on) rider.step(dt, goal(rider, number), LEVELS[set.level], cars, [me, ...list.filter(other => other !== rider && other.on)], game.road)
      show(rider)
    })
  }

  // ---- company in a free ride: they stay near you
  const AHEAD = [22, 40, 12]
  game.on('step', dt => {
    if (race) return
    const count = game.mode ? 0 : set.riders
    const bike = game.bike
    for (let i = 0; i < count; i++) {
      const rider = list[i]
      if (rider.on && Math.abs(rider.s - bike.way) < 500) continue
      const u = LANE * ((i + 1) % game.road.lanes() + 0.5)
      rider.put(rider.on ? bike.way - 130 : bike.way + AHEAD[i], u, Math.max(bike.speed, 14))
      while (rider.free(u, game.traffic.cars) === 0) rider.s += 9
    }
    ride(dt, count, (rider, i) => clamp(bike.speed + (bike.way + AHEAD[i] - rider.s) * 0.12, 0, Math.max(bike.speed + 14, 20)))
  })
  game.on('start', () => { if (!race) for (const rider of list) rider.on = false })
  game.on('menu', () => { for (const rider of list) { rider.on = false; show(rider) } })

  // ---- the race
  const text = (name, words, options) => game.screen.text(name, words, options)
  const wipe = () => { for (const name of ['light', 'place', 'left']) text(name, '') }
  const nth = place => place + (['st', 'nd', 'rd'][place - 1] || 'th')

  game.add.mode({
    name: 'Race',
    about: 'Against three computer riders through the traffic, from a standstill. How strong they are and how far it goes stands in the settings of the mod.',
    crash: 'again',

    start(ride_) {
      race = ride_
      const way = game.bike.way
      game.traffic.clear(400, 220)
      Object.assign(race, { from: way, to: way + set.distance * 1000, countdown: 3.5, home: [] })
      list.forEach((rider, i) => rider.put(way + 7 + 4 * i, [1.9, 9.4, 5.6][i] % (game.road.lanes() * LANE), 0))
    },

    step(dt, now) {
      const bike = game.bike
      if (now.countdown > 0) {
        now.countdown -= dt
        bike.speed = 0
        text('light', now.countdown > 0.5 ? String(Math.ceil(now.countdown - 0.5)) : 'GO', { x: 50, y: 26, size: 90, color: now.countdown > 0.5 ? '#ffffff' : '#7ddc6a' })
        for (const rider of list) show(rider)
        if (now.countdown > 0.5) return
      } else text('light', '')
      now.gone = (now.gone || 0) + dt
      ride(dt, 3, rider => now.gone < rider.late ? 0 : LEVELS[set.level].top * rider.skill)
      for (const rider of list) if (rider.s >= now.to && !now.home.includes(rider.name)) now.home.push(rider.name)
      const place = now.home.length + 1 + list.filter(rider => !now.home.includes(rider.name) && rider.s > bike.way).length
      text('place', nth(place) + ' of 4', { x: 50, y: 6, size: 40 })
      text('left', Math.max(0, (now.to - bike.way) / 1000).toFixed(1) + ' km', { x: 50, y: 13, size: 22 })
      if (bike.way < now.to) return
      const order = [...now.home, 'You', ...list.filter(rider => !now.home.includes(rider.name)).sort((a, b) => b.s - a.s).map(rider => rider.name)]
      now.finish(place === 1 ? 'You won!' : nth(place) + ' place', order.map((name, i) => (i + 1) + ' ' + name).join('  -  '))
    },

    end() {
      race = null
      wipe()
      for (const rider of list) { rider.on = false; show(rider) }
    }
  })

  return { list, show, figure }
}
