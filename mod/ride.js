// Ride cam: the look of a small wide camera on the tank. The bike leans in the picture and the camera goes with it, the world smears, the speed on the dash is a blur,
// the lens bends and the engine shakes. All of it is only the picture; the bike rides as before. On and off with F7.
(() => {
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), G = () => NB.G, val = (k, max = 2) => { const x = +G()[k]; return Number.isFinite(x) ? clamp(x, 0, max) : 1 };
  let k = 0; // 0 off, 1 on; in between for a moment while it is switched
  const s = () => k * k * (3 - 2 * k), rd = NB.rd = {
    on: () => !!G().nbRide,
    tick(dt) { k = clamp(k + (rd.on() ? dt : -dt) / .45, 0, 1); rd.maxV.value = .13 + .17 * s() * val('nbRdBlur'); rd.lens.value = s() * val('nbRdLens') },
    fov: () => 7 * s() * val('nbRdLens'),
    up: () => .13 * s(), back: () => .24 * s(), look: () => .03 * s(), // metres and radians
    lean: () => .24 * s() * val('nbRdLean'), deep: () => .34 * s() * val('nbRdDeep'),
    blur: v => 1.5 * s() * val('nbRdBlur') * clamp(v / 40, 0, 1),
    // one choice for hiding the speed, in place of the game's own row: with the ride cam, off, blurred, squares. The game's own value stays as it is, for the day the mod is removed
    veil: () => { const g = G(); return g.nbVeil ||= g.veil && g.veil != 'off' ? g.veil : g.nbRdDash === false ? 'off' : 'cam' },
    veiled: () => { const v = rd.veil(); return v == 'cam' ? k > .5 : v != 'off' },
    // the same bend as in the picture, so the game finds the dash and the phone where they are seen. r2: distance from the middle squared, a: width by height
    bend: (r2, a) => { const o = rd.lens.value, c = 1 + 1 / (a * a), m = 1.05922; return (1 + o * .13 * r2 * 1.316 / c) / (1 + o * .13 * 1.316) / (1 + (Math.max(1, (1 + .045 * c) / m) - 1) * Math.min(o, 1)) },
    maxV: { value: .13 }, lens: { value: 0 },
    // the engine: quick and small, stronger with speed; faster than the pictures follow, so every picture sits a little differently
    shake: (t, v, axis) => [.0021, .0013, .0026][axis] * s() * val('nbRdShake') * (.35 + .65 * clamp(v / 70, 0, 1)) * (Math.sin(t * [131, 97, 113][axis] + axis) * .55 + Math.sin(t * [211, 167, 187][axis]) * .3 + Math.sin(t * [23, 17, 29][axis] + 2 * axis) * .5),
    rows: () => [{ t: 'head', n: 'Ride cam' }, { k: 'nbRide', t: 'flag', n: 'Ride cam', d: () => 'A small wide camera on the tank, as in the videos: the bike leans in the picture and everything beside you smears. F7 switches it while riding. The bike rides as before.' },
      ...[['nbRdLean', 'Camera leans along', 'How far the horizon tilts when you lean.'], ['nbRdDeep', 'Deeper lean', 'How much deeper the bike leans in the picture than on the road.'], ['nbRdBlur', 'Long exposure', 'How far cars, trees and road smear. Motion blur in Graphics counts for it too.'], ['nbRdLens', 'Camera lens', 'Wide and bent, with coloured rims and darker corners.'], ['nbRdShake', 'Engine shake', 'How much the engine shakes the camera. Camera shake at 0% turns it off too.']].map(([k, n, t]) => ({ k, t: 'range', lo: 0, hi: 2, st: .05, n, if: () => rd.on(), d: () => t })),],
    veilRow: () => ({ k: 'nbVeil', t: 'pick', n: 'Hide the speed', o: () => (rd.veil(), [['cam', 'With ride cam'], ['off', 'Off'], ['blur', 'Blurred'], ['pixel', 'Pixelated']]), d: v => ({ cam: 'The speed on dash and phone is blurred while the ride cam is on.', off: 'The speed on dash and phone can always be read.', blur: 'The speed on dash and phone is always blurred.', pixel: 'The speed on dash and phone is always covered with squares.' })[v] }),
  };
  // more colour looks, for dusk and night. e light, g contrast, sat colour in shadow, middle and light, lo, mid, hi: tint as green-red and blue-yellow
  const base = { p: .16, toe: .004, w: 7, hue: .45, vib: .1, sep: .1, mv: [], ck: [.92, .93, .95], far: [1, 1, 1] }, LOOKS = {
    nbDay: ['Grey day', 'A pale, white sky and hardly any colour but the red of the lamps.', { e: 1.5, g: 1.2, toe: .007, sat: [.5, .5, .4], lo: [-.004, -.004], mid: [-.004, -.004], hi: [-.003, -.004], mv: [[27, 30, 0, 2.5], [62, 34, 0, .6], [120, 40, 4, .8]] }],
    nbGold: ['Golden hour', 'Warm light over everything, brown shadows.', { e: 1.2, g: 1.18, sat: [.9, 1.2, 1.1], lo: [.004, .008], mid: [.010, .034], hi: [.008, .040] }],
    nbCold: ['Cold night', 'Deep blue, only the lamps stay warm.', { e: .95, g: 1.24, sat: [1, 1, .9], lo: [.002, -.040], mid: [.002, -.052], hi: [.001, -.034], mv: [[27, 26, 0, 1.6]] }],
    nbRose: ['Rose', 'Violet road, pink sky.', { e: 1.15, g: 1.14, sat: [1, 1.15, 1.1], lo: [.028, -.034], mid: [.040, -.032], hi: [.034, -.008] }],
    nbFilm: ['Old film', 'Faded, green in the shadows and yellow in the light.', { e: 1.3, g: .96, p: .19, toe: .001, sat: [.6, .7, .7], lo: [-.016, .008], mid: [-.010, .014], hi: [-.002, .032], mv: [[27, 26, 0, 1.6]] }],
    nbDark: ['Dark brown', 'Nearly black, with a brown sky. Red lamps burn in it.', { e: .72, g: 1.32, toe: .009, sat: [.6, .55, .5], lo: [.003, .004], mid: [.006, .012], hi: [.009, .017], mv: [[27, 30, 0, 2.4]] }],
    nbMono: ['Black and white', 'No colour at all.', { e: 1.12, g: 1.26, sat: [0, 0, 0], lo: [0, 0], mid: [0, 0], hi: [0, 0] }],
  };
  NB.lookNotes = Object.fromEntries(Object.entries(LOOKS).map(([k, x]) => [k, x[1]]));
  NB.looks = (list, all) => { for (const [k, [n, , x]] of Object.entries(LOOKS)) { list.push([k, n]); all.dusk[k] = { ...base, ...x }; all.night[k] = { ...base, ...x, e: x.e * 1.55, p: .045, toe: .003, w: 10 } } };
  addEventListener('keydown', e => { if (e.code != 'F7' || e.repeat || !NB.riding()) return; e.preventDefault(); G().nbRide = !rd.on(); NB.save() });
})();
