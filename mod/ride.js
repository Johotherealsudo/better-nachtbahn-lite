// Ride cam: the look of a small wide camera on the tank. The bike leans in the picture and the camera goes with it, the world smears, the speed on the dash is a blur,
// the lens bends and the engine shakes. All of it is only the picture; the bike rides as before. On and off with F7.
(() => {
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
    G = () => NB.G,
    val = (k, max = 2) => {
      const x = +G()[k];
      return Number.isFinite(x) ? clamp(x, 0, max) : 1;
    };
  let k = 0; // 0 off, 1 on; in between for a moment while it is switched
  const s = () => k * k * (3 - 2 * k),
    rd = (NB.rd = {
      on: () => !!G().nbRide,
      tick(dt) {
        k = clamp(k + (rd.on() ? dt : -dt) / 0.45, 0, 1);
        rd.maxV.value = 0.13 + 0.17 * s() * val('nbRdBlur');
        rd.lens.value = s() * val('nbRdLens');
        rd.arm.value = NB.mp?.game?.mode() == 'crash' ? 0 : 0.5 * s();
      },
      fov: () => 7 * s() * val('nbRdLens'),
      up: () => 0.13 * s(),
      back: () => 0.24 * s(),
      look: () => 0.03 * s(), // metres and radians
      lean: () => 0.24 * s() * val('nbRdLean'),
      deep: () => 0.34 * s() * val('nbRdDeep'),
      blur: v => 1.5 * s() * val('nbRdBlur') * clamp(v / 40, 0, 1),
      // one choice for hiding the speed, in place of the game's own row: with the ride cam, off, blurred, squares. The game's own value stays as it is, for the day the mod is removed
      veil: () => {
        const g = G();
        return (g.nbVeil ||= g.veil && g.veil != 'off' ? g.veil : g.nbRdDash === false ? 'off' : 'cam');
      },
      veiled: () => {
        const v = rd.veil();
        return v == 'cam' ? k > 0.5 : v != 'off';
      },
      // the same bend as in the picture, so the game finds the dash and the phone where they are seen. r2: distance from the middle squared, a: width by height
      bend: (r2, a) => {
        const o = rd.lens.value,
          c = 1 + 1 / (a * a),
          m = 1.05922;
        return (
          (1 + (o * 0.13 * r2 * 1.316) / c) /
          (1 + o * 0.13 * 1.316) /
          (1 + (Math.max(1, (1 + 0.045 * c) / m) - 1) * Math.min(o, 1))
        );
      },
      arm: { value: 0 }, // metres added to the upper arm: this camera sits behind the rider's eyes and would see the open end of the sleeve
      maxV: { value: 0.13 },
      lens: { value: 0 },
      // the engine: quick and small, stronger with speed; faster than the pictures follow, so every picture sits a little differently
      shake: (t, v, axis) =>
        [0.0021, 0.0013, 0.0026][axis] *
        s() *
        val('nbRdShake') *
        (0.35 + 0.65 * clamp(v / 70, 0, 1)) *
        (Math.sin(t * [131, 97, 113][axis] + axis) * 0.55 +
          Math.sin(t * [211, 167, 187][axis]) * 0.3 +
          Math.sin(t * [23, 17, 29][axis] + 2 * axis) * 0.5),
      rows: () => [
        { t: 'head', n: 'Ride cam' },
        {
          k: 'nbRide',
          t: 'flag',
          n: 'Ride cam',
          d: () =>
            'A small wide camera on the tank, as in the videos: the bike leans in the picture and everything beside you smears. F7 switches it while riding. The bike rides as before.',
        },
        ...[
          ['nbRdLean', 'Camera leans along', 'How far the horizon tilts when you lean.'],
          ['nbRdDeep', 'Deeper lean', 'How much deeper the bike leans in the picture than on the road.'],
          ['nbRdBlur', 'Long exposure', 'How far cars, trees and road smear. Motion blur in Graphics counts for it too.'],
          ['nbRdLens', 'Camera lens', 'Wide and bent, with coloured rims and darker corners.'],
          ['nbRdShake', 'Engine shake', 'How much the engine shakes the camera. Camera shake at 0% turns it off too.'],
        ].map(([k, n, t]) => ({ k, t: 'range', lo: 0, hi: 2, st: 0.05, n, if: () => rd.on(), d: () => t })),
      ],
      veilRow: () => ({
        k: 'nbVeil',
        t: 'pick',
        n: 'Hide the speed',
        o: () => (
          rd.veil(),
          [
            ['cam', 'With ride cam'],
            ['off', 'Off'],
            ['blur', 'Blurred'],
            ['pixel', 'Pixelated'],
          ]
        ),
        d: v =>
          ({
            cam: 'The speed on dash and phone is blurred while the ride cam is on.',
            off: 'The speed on dash and phone can always be read.',
            blur: 'The speed on dash and phone is always blurred.',
            pixel: 'The speed on dash and phone is always covered with squares.',
          })[v],
      }),
    });
  // more colour looks, for dusk and night. e light, g contrast, sat colour in shadow, middle and light, lo, mid, hi: tint as green-red and blue-yellow
  const base = { p: 0.16, toe: 0.004, w: 7, hue: 0.45, vib: 0.1, sep: 0.1, mv: [], ck: [0.92, 0.93, 0.95], far: [1, 1, 1] },
    LOOKS = {
      nbDay: [
        'Grey day',
        'A pale, white sky and hardly any colour but the red of the lamps.',
        {
          e: 1.5,
          g: 1.2,
          toe: 0.007,
          sat: [0.5, 0.5, 0.4],
          lo: [-0.004, -0.004],
          mid: [-0.004, -0.004],
          hi: [-0.003, -0.004],
          mv: [
            [27, 30, 0, 2.5],
            [62, 34, 0, 0.6],
            [120, 40, 4, 0.8],
          ],
        },
      ],
      nbGold: [
        'Golden hour',
        'Warm light over everything, brown shadows.',
        { e: 1.2, g: 1.18, sat: [0.9, 1.2, 1.1], lo: [0.004, 0.008], mid: [0.01, 0.034], hi: [0.008, 0.04] },
      ],
      nbCold: [
        'Cold night',
        'Deep blue, only the lamps stay warm.',
        {
          e: 0.95,
          g: 1.24,
          sat: [1, 1, 0.9],
          lo: [0.002, -0.04],
          mid: [0.002, -0.052],
          hi: [0.001, -0.034],
          mv: [[27, 26, 0, 1.6]],
        },
      ],
      nbRose: [
        'Rose',
        'Violet road, pink sky.',
        { e: 1.15, g: 1.14, sat: [1, 1.15, 1.1], lo: [0.028, -0.034], mid: [0.04, -0.032], hi: [0.034, -0.008] },
      ],
      nbFilm: [
        'Old film',
        'Faded, green in the shadows and yellow in the light.',
        {
          e: 1.3,
          g: 0.96,
          p: 0.19,
          toe: 0.001,
          sat: [0.6, 0.7, 0.7],
          lo: [-0.016, 0.008],
          mid: [-0.01, 0.014],
          hi: [-0.002, 0.032],
          mv: [[27, 26, 0, 1.6]],
        },
      ],
      nbDark: [
        'Dark brown',
        'Nearly black, with a brown sky. Red lamps burn in it.',
        {
          e: 0.72,
          g: 1.32,
          toe: 0.009,
          sat: [0.6, 0.55, 0.5],
          lo: [0.003, 0.004],
          mid: [0.006, 0.012],
          hi: [0.009, 0.017],
          mv: [[27, 30, 0, 2.4]],
        },
      ],
      nbMono: ['Black and white', 'No colour at all.', { e: 1.12, g: 1.26, sat: [0, 0, 0], lo: [0, 0], mid: [0, 0], hi: [0, 0] }],
    };
  NB.lookNotes = Object.fromEntries(Object.entries(LOOKS).map(([k, x]) => [k, x[1]]));
  NB.looks = (list, all) => {
    for (const [k, [n, , x]] of Object.entries(LOOKS)) {
      list.push([k, n]);
      all.dusk[k] = { ...base, ...x };
      all.night[k] = { ...base, ...x, e: x.e * 1.55, p: 0.045, toe: 0.003, w: 10 };
    }
  };
  addEventListener('keydown', e => {
    if (e.code != 'F7' || e.repeat || !NB.riding()) return;
    e.preventDefault();
    G().nbRide = !rd.on();
    NB.save();
  });
})();
