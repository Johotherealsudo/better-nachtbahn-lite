// The cameras: what the ride looks as if it was filmed with. A real camera bends the picture, blows out a bright sky,
// sharpens too much or too little, has noise in the dark and moves with the body that carries it.
export { film, cameraNames }

// bend: lens, fov: degrees added, light: exposure, edge: sharpening (below 0 soft), clip: how early bright parts turn white,
// con: contrast, sat: colour, lift: grey in the black, low and high: colour of shadows and lights, noise: strength,
// size: of the noise in pixels at 1080 lines, spots: noise in colours, glow: red rim round lamps, dark: corners,
// open: how much the shadows are opened, sway: movement
const NONE = { bend: 0, fov: 0, light: 1, edge: 0, clip: 0, con: 1, sat: 1, lift: 0, low: [1, 1, 1], high: [1, 1, 1], noise: 0, size: 1, spots: 0, glow: 0, dark: 0, open: 0, sway: 0 }
const CAMERAS = {
  'Action camera': { bend: 0.9, fov: 7, light: 1.34, edge: 0.6, clip: 0.55, con: 1.16, sat: 1.12, lift: 0.006, low: [0.93, 1, 1.07], high: [1.02, 1, 0.97], noise: 0.012, size: 1.3, spots: 0.3, dark: 0.12, sway: 0.5 },
  'Body camera': { bend: 1.35, fov: 8, light: 1.32, edge: -0.35, clip: 0.8, con: 1.06, sat: 0.66, lift: 0.022, low: [0.94, 1.03, 1], high: [1.03, 1.01, 0.93], noise: 0.034, size: 2, spots: 0.7, dark: 0.55, sway: 1.3 },
  'Film camera': { fov: -6, light: 1.04, edge: -0.3, clip: 0.15, con: 1.12, sat: 0.92, lift: 0.014, low: [0.9, 1.01, 1.08], high: [1.07, 1.01, 0.91], noise: 0.024, size: 1.7, spots: 0.15, glow: 0.7, dark: 0.3, sway: 0.25 },
  'Phone video': { bend: 0.15, fov: -2, light: 1.2, edge: 0.75, con: 1.05, sat: 1.18, high: [1.01, 1, 0.99], noise: 0.007, size: 1.2, spots: 0.2, dark: 0.04, open: 0.9, sway: 0.35 }
}
const cameraNames = ['Off', ...Object.keys(CAMERAS)]

// ---- the lines for the game's last picture step. cam: the numbers above, bend: how far the lens bends
const BEFORE = `
if(cam[18]>.5){
  vec3 edge_=c-n*.25*(c/max(c4.rgb,vec3(1e-3)));
  if(cam[1]>0.)c+=clamp(edge_*cam[1],-.35*c-.01,.35*c+.01);else c-=edge_*-cam[1];
  vec3 lamp_=texture2D(tB,u).rgb;c+=max(lamp_.r*.6+lamp_.g*.3,0.)*vec3(1.,.24,.06)*cam[9]*.55;
  c=max(c,0.)*cam[0];
}`
const AFTER = `
if(cam[18]>.5){
  c=clamp(c,0.,1.);float y=dot(c,vec3(.21,.72,.07));
  // phone: dark parts opened, bright ones held back, the colours kept
  float o_=y+cam[11]*(.30*y*(1.-y)*(1.-y)*2.2-.16*y*y*smoothstep(.55,1.,y));c*=o_/max(y,1e-3);y=o_;
  c=mix(vec3(y),c,cam[4]*(1.-.45*cam[2]*smoothstep(.62,1.,y)));
  c=mix(c,c*c*(3.-2.*c),clamp((cam[3]-1.)*2.4,0.,1.));
  c=mix(c,vec3(1.),cam[2]*smoothstep(.70,.98,y)*.75);
  c*=mix(vec3(cam[12],cam[13],cam[14]),vec3(cam[15],cam[16],cam[17]),smoothstep(.08,.62,y));
  c=c*(1.-cam[5])+cam[5];
  c*=1.-cam[10]*smoothstep(.35,1.5,r2);
  vec2 g_=floor(gl_FragCoord.xy/cam[7]);float t_=fract(time*1.31)*417.;
  vec3 z_=vec3(h(g_+t_),h(g_+t_+53.),h(g_+t_+109.))+vec3(h(gl_FragCoord.xy+t_+7.))-1.;
  c+=mix(vec3(z_.g),z_,cam[8])*cam[6]*(1.25-.95*y)*smoothstep(-.02,.10,y);
  c=clamp(c,0.,1.);
}
`
// [text of the game, what stands there instead]
const LENS = [
  ['uniform sampler3D lut;', 'uniform sampler3D lut;uniform float cam[20];uniform float bend;'],
  ['(1.+.045*r2)/(1.+.045*1.316)', '(1.+.045*r2)/(1.+.045*1.316)*(1.+bend*.13*r2*1.316/(1.+1./(asp*asp)))/(1.+bend*.13*1.316)/mix(1.,max(1.,(1.+.045*(1.+1./(asp*asp)))/(1.+.045*1.316)),min(bend,1.))'],
  ['vec2 ca=p*r2*.0011;', 'vec2 ca=p*(r2*.0011+r2*1.316/(1.+1./(asp*asp))*bend*.0034);'],
  ['c+=texture2D(tB,u).rgb*vec3(.50,.36,.33)*bloomK;', 'c+=texture2D(tB,u).rgb*vec3(.50,.36,.33)*bloomK;c*=1.-min(bend,1.6)*.42*smoothstep(.30,1.35,r2*1.316/(1.+1./(asp*asp)));'],
  ['c*=expo*(1.-.30*smoothstep(.15,1.35,r2));', 'c*=expo*(1.-.30*smoothstep(.15,1.35,r2));' + BEFORE],
  ['vec3 n8=vec3(', AFTER + 'vec3 n8=vec3(']
]
const MARK = 'BETTERCAM'

// ride: { lens() }, how far the ride cam bends the picture
function film(game, mod, set, ride) {
  const now = () => ({ ...NONE, ...CAMERAS[set.camera] })
  const on = () => set.camera in CAMERAS
  // slow and never the same twice: a body breathes and carries the camera, at speed the wind pulls at it
  const drift = (t, a) =>
    Math.sin(t * [0.83, 0.61, 0.71][a] + a * 1.7) * 0.5 +
    Math.sin(t * [2.1, 1.73, 1.9][a] + a) * 0.32 +
    Math.sin(t * [5.3, 6.1, 4.7][a] + 2 * a) * 0.18

  game.shader(text => {
    if (!text.includes('#define ' + MARK)) return text
    for (const [old, line] of LENS) text = text.replace(old, () => line)
    return text
  })

  const numbers = new Float32Array(20)
  const bend = { value: 0 }
  const last = () => game.get('main.post').mFin
  // the last picture step is built anew once when a camera comes on, and once when it goes
  function build(want) {
    const step = last()
    const has = !!step.defines && MARK in step.defines
    if (want === has) return
    if (want) {
      Object.assign(step.uniforms, { cam: { value: numbers }, bend })
      step.defines = { ...step.defines, [MARK]: 1 }
    } else {
      delete step.defines[MARK]
      delete step.uniforms.cam
      delete step.uniforms.bend
    }
    step.needsUpdate = true
  }

  function tick() {
    // the game covers the speed on the dash where it stands in the picture: a bent picture would show it beside the cover
    const hidden = game.get('settings.veiled')()
    const x = now()
    bend.value = hidden ? 0 : Math.max(x.bend, ride.lens())
    build(on() || ride.lens() > 0)
    // in the dark a camera turns itself up: brighter, less contrast, more noise
    if (on() && game.world.time === 'night') Object.assign(x, { light: x.light * 1.75, con: 1, clip: x.clip * 0.4, dark: x.dark * 0.45, noise: x.noise * 1.35, lift: x.lift + 0.012 })
    const lines = Math.max(1, game.get('main.post').oh / 1080)
    numbers.set([x.light, x.edge, x.clip, x.con, x.sat, x.lift, x.noise, x.size * lines, x.spots, x.glow, x.dark, x.open, ...x.low, ...x.high, on() ? 1 : 0, 0])
  }
  game.on('before', tick)
  mod.onOff(() => build(false))

  return {
    fov: () => now().fov,
    // a: 0 up and down, 1 left and right, 2 tilt. In radians
    sway: (t, a) => on() ? [0.0052, 0.0036, 0.0075][a] * now().sway * (0.35 + 0.65 * Math.min(1, game.bike.speed / 60)) * drift(t, a) : 0
  }
}
