// Real light: one more step between the finished scene and its motion blur. The game bakes its light, so nothing darkens the
// corners between things while they move. From the picture and its depth this step works out: soft shade in corners, under cars and
// between the plants, the low sun with the long shadows of cars, rails and trees, light that streams past trees and lorries,
// a road that mirrors what stands on it, and the soft glow of a real lens.
export { light, lightNames }

// shade, light beams, lens, sun, mirror, colour
const LEVEL = { Real: [1.1, 0.5, 2, 1.25, 0.8, 0.6], Extreme: [1.6, 0.9, 3.2, 1.6, 1.25, 1.1] }
const lightNames = ['Original', ...Object.keys(LEVEL)]
// the sun of every sky: its colour, and its height (0 horizon, 1 overhead). Zeros: the sky is closed
const SUNS = {
  'Golden hour': { sun: [7, 3.6, 1.2], el: 0.055 },
  'Pink sunset': { sun: [4.2, 1.5, 0.9], el: 0.02 },
  'Clear day': { sun: [8, 7.4, 6.4], el: 0.34 },
  'Overcast': { sun: [0, 0, 0], el: 0.3 },
  'Storm': { sun: [0.5, 0.42, 0.28], el: 0.02 },
  'Sunrise': { sun: [6, 4, 2.2], el: 0.035 },
  'Blue hour': { sun: [0, 0, 0], el: 0 },
  'Milky Way': { sun: [0, 0, 0], el: 0 }
}
const POS = `
uniform sampler2D tD;uniform mat4 iP,iC;uniform float dk;
// the bike has the first slice of the depth and a projection of its own
vec4 at(vec2 u){
  float d=textureLod(tD,u,0.).r;
  bool own=d<dk;
  vec4 p=(own?iC:iP)*vec4(vec3(u,own?d/dk:d)*2.-1.,1.);
  return vec4(p.xyz/p.w,own?1.:d>=.99999?2.:0.);
}`
const SHADE = `
uniform vec2 px;uniform float asp,fy,hasSun;uniform vec3 L,U;uniform mat4 P_;${POS}
void main(){
  vec4 P=at(v);
  float D=-P.z;
  if(P.w>1.5||D>160.){gl_FragColor=vec4(1.,D,1.,1.);return;}
  vec3 r=at(v+vec2(px.x,0.)).xyz-P.xyz,l=P.xyz-at(v-vec2(px.x,0.)).xyz;
  vec3 t=at(v+vec2(0.,px.y)).xyz-P.xyz,b=P.xyz-at(v-vec2(0.,px.y)).xyz;
  vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
  float R=P.w>.5?.22*D:mix(.9,2.6,smoothstep(6.,50.,D));
  float reach=clamp(R*fy/D*.5,3.*px.y,.16);
  // sixteen turns of the star, sorted so that the 4x4 blur below sees each of them once
  ivec2 I=ivec2(gl_FragCoord.xy)&3;
  float turn=float((I.x*5+I.y*11+(I.x^I.y)*3)&15)/16.,sum=0.;
  for(int i=0;i<6;i++){
    float a=(float(i)+turn)*1.0471976;
    vec2 d=vec2(cos(a)/asp,sin(a))*reach;
    float top=0.;
    for(int j=0;j<4;j++){
      float k=(float(j)+.35+.65*fract(turn*7.))/4.;
      vec4 S=at(v+d*k*k);
      if(S.w!=P.w)continue;
      vec3 q=S.xyz-P.xyz;
      float len=length(q);
      top=max(top,(dot(q,N)/max(len,1e-4)-.12)*clamp(1.-len*len/(R*R),0.,1.));
    }
    sum+=top;
  }
  // the sun: walk from here towards it; whatever stands in the way throws its shadow here
  float lit=1.;
  if(hasSun>0.&&P.w<.5){
    vec3 A=P.xyz+N*(.03+.004*D);
    for(int i=0;i<26;i++){
      float k=(float(i)+.3+.7*turn)/26.,far=.12+110.*k*k*k;
      vec3 q=A+L*far;
      vec4 c=P_*vec4(q,1.);
      if(c.w<=0.)break;
      vec2 u=c.xy/c.w*.5+.5;
      if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;
      vec4 S=at(u);
      if(S.w>.5)continue;
      float behind=S.z-q.z;
      if(behind>.03+.012*far&&behind<.7+.35*far){lit=smoothstep(.8,1.,k);break;}
    }
    // ground takes all the light that reaches it; what stands upright shows the side away from the sun, and leaves let some of it through
    float flat_=smoothstep(.5,.85,dot(N,U));
    lit=mix(max(lit*(.85+.3*dot(N,L)),.62),lit,flat_);
  }
  // the bike and the rider: the low sun ahead lies on tank, screen edge, arms and gloves
  float own=0.;
  if(hasSun>0.&&P.w>.5){vec3 H=normalize(L-normalize(P.xyz));own=.55*max(dot(N,L),0.)+pow(max(dot(N,H),0.),14.);}
  gl_FragColor=vec4(clamp(1.-sum/6.*1.5,0.,1.),D,lit,own);
}`
const SMOOTH = `
uniform sampler2D t;uniform vec2 px;
void main(){
  vec2 m=texture2D(t,v).rg;vec3 s=vec3(0.);float w=0.;
  for(int y=0;y<4;y++)for(int x=0;x<4;x++){
    vec4 e=texture2D(t,v+(vec2(x,y)-1.5)*px);
    float k=exp(-abs(e.g-m.g)/(.02*m.g+.02)*2.)+1e-4;
    s+=e.rba*k;w+=k;
  }
  gl_FragColor=vec4(s.x/w,m.g,s.y/w,s.z/w);
}`
const SHAFT = `
uniform sampler2D t;uniform vec2 sun;uniform float asp;${POS}
void main(){
  vec3 s=vec3(0.);float W=0.;
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  for(int i=0;i<28;i++){
    float k=(float(i)+j)/28.;
    vec2 u=mix(v,sun,k*.85);
    if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;
    float w=1.-k*.8;W+=w;
    if(textureLod(tD,u,0.).r<.99999)continue;
    vec2 q=(u-sun)*vec2(asp,1.);
    s+=min(textureLod(t,u,0.).rgb,vec3(4.))*exp(-dot(q,q)*9.)*w;
  }
  gl_FragColor=vec4(s/max(W,1.),1.);
}`
const SMALL = `
uniform sampler2D t;uniform vec2 px;
void main(){vec3 s=vec3(0.);for(int y=0;y<4;y++)for(int x=0;x<4;x++)s+=min(max(texture2D(t,v+(vec2(x,y)-1.5)*px).rgb,0.),vec3(12.));gl_FragColor=vec4(s/16.,1.);}`
const MIX = `
uniform sampler2D t,tA,tAO,tS,tG;uniform vec3 k,warm,L,U;uniform float show,sunK,mir,look;uniform mat4 P_;${POS}
// what the asphalt mirrors: walk along the mirrored look until something stands in the way, else the sky or the trees far behind it
vec3 mirror(vec3 A,vec3 r){
  for(int i=0;i<18;i++){
    float k=(float(i)+1.)/18.,far=.4+110.*k*k*k;
    vec3 q=A+r*far;
    vec4 c=P_*vec4(q,1.);
    if(c.w<=0.)break;
    vec2 u=c.xy/c.w*.5+.5;
    if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;
    vec4 S=at(u);
    if(S.w>.5)continue;
    float behind=S.z-q.z;
    if(behind>.05&&behind<.8+.3*far)return mix(textureLod(t,u,0.).rgb,textureLod(tG,u,0.).rgb,.45);
  }
  vec4 c=P_*vec4(r,0.);
  return textureLod(tG,clamp(c.xy/max(c.w,1e-3)*.5+.5,.02,.98),0.).rgb;
}
void main(){
  vec4 c=texture2D(t,v);vec4 P=at(v);
  vec4 ao=texture2D(tAO,v);
  float D=-P.z,l=dot(c.rgb,vec3(.21,.72,.07));
  // lamps, screens and the far haze shine by themselves and take no shade
  float a=P.w>1.5?0.:k.x*(1.-smoothstep(1.,2.5,l))*(P.w>.5?.75:exp(-D/110.));
  float o=mix(1.,ao.r,min(a,1.));if(a>1.)o*=mix(1.,ao.r,a-1.);
  if(show>.5){gl_FragColor=vec4(show>1.5?vec3(ao.b)*.6:vec3(o),c.a);return;}
  // light bounces in bright corners: their shade is thinner and keeps the colour
  vec3 b=c.rgb/(l+.25);c.rgb*=mix(vec3(o),pow(vec3(o),1.25-.45*min(b,vec3(1.))),.6);
  // in the sun warm and brighter, in the shadow the cold light of the sky alone
  if(P.w<.5&&sunK>0.)c.rgb*=mix(vec3(1.),mix(vec3(.40,.47,.60),warm,ao.b),sunK*exp(-D/130.)*(1.-smoothstep(1.,2.5,l)));
  vec3 g=texture2D(tG,v).rgb;
  float gw=dot(g,vec3(.21,.72,.07));
  if(mir>0.&&P.w<.5&&textureLod(tA,v,0.).a>.9975&&textureLod(tA,v,0.).a<.9993){
    vec3 d=normalize(P.xyz);
    float f=mir*(.05+.85*pow(1.-max(dot(-d,U),0.),3.2))*exp(-D/260.);
    c.rgb=mix(c.rgb,min(mirror(P.xyz+U*.02,reflect(d,U)),vec3(3.))*clamp(l/(gw+.01),.6,1.3),min(f,.7));
  }
  if(P.w>.5&&P.w<1.5&&sunK>0.)c.rgb+=warm*sunK*ao.a*(.05+.9*min(c.rgb,vec3(1.)))*.55;
  // the low sun mirrors itself in the asphalt, stretched towards you and broken by the grain and the wheel tracks
  float ra=textureLod(tA,v,0.).a;
  if(sunK>0.&&P.w<.5&&ra>.9975&&ra<.9993){
    vec3 V=-normalize(P.xyz),H=normalize(V+L);
    float nh=max(dot(U,H),0.),al=.034,q=nh*nh*(al-1.)+1.,F=.04+.96*pow(1.-max(dot(V,H),0.),5.);
    c.rgb+=warm*sunK*ao.b*min(al/(3.1416*q*q)*F*.6,5.)*clamp(l/(gw+.01),.35,1.8)*exp(-D/400.);
  }
  // a little more depth between neighbouring surfaces, then the glow of the lens
  if(P.w<1.5)c.rgb*=clamp(pow((l+.02)/(gw+.02),.10*k.z),.7,1.35);
  else c.rgb*=clamp(pow((l+.02)/(gw+.02),.22*k.z),.75,1.3);
  c.rgb=mix(c.rgb,g,.045*k.z)+max(g-.8,0.)*.10*k.z;
  c.rgb+=texture2D(tS,v).rgb*k.y*(P.w>.5&&P.w<1.5?.10:P.w>1.5?.10:.04+.20*smoothstep(10.,200.,D));
  // colour of a real camera: deeper darks, brighter lights, richer colours
  float e=max(dot(c.rgb,vec3(.21,.72,.07)),1e-4);
  c.rgb=max(mix(vec3(e),c.rgb,1.+.28*look),0.)*clamp(pow(e/.22,.24*look),.45,1.6);
  gl_FragColor=vec4(c.rgb,c.a);
}`

let R = null
function make(p) {
  const M = p.mBlur.constructor,
    T = p.blur.constructor,
    type = p.blur.texture.type,
    soft = p.b1.texture.minFilter,
    vec2 = p.mBlur.uniforms.px.value.constructor,
    mat = p.mTaa.uniforms.iC.value.constructor,
    vert = p.mBlur.vertexShader
  const depth = { tD: { value: null }, iP: { value: new mat() }, iC: { value: new mat() }, dk: { value: 0 } }
  const m = (u, f) => new M({ uniforms: u, vertexShader: vert, fragmentShader: 'precision highp float;varying vec2 v;\n' + f, depthTest: false, depthWrite: false })
  const t = () => new T(4, 4, { type, minFilter: soft, magFilter: soft, depthBuffer: false })
  const val = x => ({ value: x }),
    v2 = () => val(new vec2()),
    asp = val(1.78)
  const Vec3 = p.mTaa.uniforms.T.value.constructor
  const L = val(new Vec3()),
    U = val(new Vec3())
  return {
    p,
    depth,
    asp,
    ao: t(),
    ao2: t(),
    sh: t(),
    g: t(),
    g2: t(),
    out: t(),
    dir: new Vec3(),
    mShade: m({ ...depth, px: v2(), asp, fy: val(1), hasSun: val(0), L, U, P_: val(new mat()) }, SHADE),
    mSmooth: m({ t: val(null), px: v2() }, SMOOTH),
    mShaft: m({ ...depth, t: val(null), sun: v2(), asp }, SHAFT),
    mSmall: m({ t: val(null), px: v2() }, SMALL),
    mMix: m({ ...depth, L, U, tA: val(null), t: val(null), tAO: val(null), tS: val(null), tG: val(null), k: val(new Vec3()), warm: val(new Vec3()), show: val(0), sunK: val(0), mir: val(0), look: val(0), P_: val(new mat()) }, MIX),
  }
}

function light(game, mod, set) {
  // The road tells the later steps in the picture's fourth number that it is road. The game does that in the rain only.
  game.shader(text => text.replace(
    /(gl_FragColor\.a=1\.-\.0075\*wet_\*pv;[^\n]*\n)(#endif)/,
    '$1#else\n  gl_FragColor.a=1.-.0015*pv;\n$2'
  ))

  // p: the game's picture pipeline, tex: the finished scene, cam: its camera, o: the bike's own projection
  function step(p, tex, cam, o) {
    const lines = game.get('settings.settings').lines
    const k = lines && lines < 900 ? null : LEVEL[set.light]
    if (!k) return tex
    if (R?.p != p) R = make(p)
    const w = p.ow,
      h = p.oh,
      pass = (m, to) => p.pass(m, to)
    if (R.w != w || R.h != h) {
      R.w = w
      R.h = h
      for (const x of [R.ao, R.ao2]) x.setSize(w >> 1, h >> 1)
      R.sh.setSize(w >> 2, h >> 2)
      for (const x of [R.g, R.g2]) x.setSize(w >> 4, h >> 4)
      R.out.setSize(w, h)
      R.mShade.uniforms.px.value.set(2 / w, 2 / h)
      R.mSmooth.uniforms.px.value.set(2 / w, 2 / h)
      R.mSmall.uniforms.px.value.set(4 / w, 4 / h)
    }
    const d = R.depth
    d.tD.value = p.main.depthTexture
    d.iP.value.copy(cam.projectionMatrixInverse)
    d.iC.value.copy(p.mTaa.uniforms.iC.value)
    d.dk.value = o.CK.k < 1 ? o.CK.k : 0
    R.asp.value = w / h
    R.mShade.uniforms.fy.value = cam.projectionMatrix.elements[5]
    // where the sun stands: the game's own, or that of the chosen sky. No sun by night, in the rain and under a closed sky
    const night = p.nt.value > 0,
      sky = SUNS[set.sky],
      power = night || p.rain ? 0 : sky ? Math.min(1, Math.max(...sky.sun) / 5) : 0.75,
      up = Math.max(0.13, sky ? sky.el : 0.16)
    const sh = R.mShade.uniforms
    sh.hasSun.value = power
    sh.L.value.set(0.309, up, -0.951).transformDirection(cam.matrixWorldInverse)
    sh.U.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse)
    sh.P_.value.copy(cam.projectionMatrix)
    pass(R.mShade, R.ao)
    R.mSmooth.uniforms.t.value = R.ao.texture
    pass(R.mSmooth, R.ao2)

    // the sun of dusk stands where the game and every sky of the mod put it
    const s = R.dir.set(0.309, 0.05, -0.951).transformDirection(cam.matrixWorldInverse)
    const ray = power * k[1] * Math.max(0, Math.min(1, (-s.z - 0.15) / 0.35))
    if (ray) {
      const e = cam.projectionMatrix.elements
      R.mShaft.uniforms.sun.value.set((e[0] * s.x + e[4] * s.y + e[8] * s.z) / -s.z / 2 + 0.5, (e[1] * s.x + e[5] * s.y + e[9] * s.z) / -s.z / 2 + 0.5)
      R.mShaft.uniforms.t.value = tex
      pass(R.mShaft, R.sh)
    }
    R.mSmall.uniforms.t.value = tex
    pass(R.mSmall, R.g)
    const g = p.mGauss.uniforms
    for (const q of [1, 2.4]) {
      g.t.value = R.g.texture
      g.d.value.set((q * 16) / w, 0)
      pass(p.mGauss, R.g2)
      g.t.value = R.g2.texture
      g.d.value.set(0, (q * 16) / h)
      pass(p.mGauss, R.g)
    }
    const u = R.mMix.uniforms
    u.t.value = tex
    u.tA.value = p.main.texture
    u.tAO.value = R.ao2.texture
    u.tS.value = R.sh.texture
    u.tG.value = R.g.texture
    u.k.value.set(night ? k[0] * 0.35 : k[0], ray, night ? k[2] * 0.5 : k[2])
    u.sunK.value = Math.min(1, power * 0.8 * k[3])
    if (sky) {
      const m = Math.max(...sky.sun, 0.01)
      u.warm.value.set(...sky.sun.map(x => 1.3 + 0.6 * (x / m - 0.6)))
    } else u.warm.value.set(1.6, 1.24, 0.98)
    u.mir.value = p.rain ? 0 : k[4]
    u.look.value = night ? 0 : k[5]
    u.P_.value.copy(cam.projectionMatrix)
    pass(R.mMix, R.out)
    return R.out.texture
  }

  // the scene is handed over when the game asks for the first step of the blur
  let camera = null
  let own = null
  game.change('main.post.pass', () => function (material, target) {
    if (camera && material === this.mBlur) {
      const c = camera
      camera = null
      material.uniforms.tC.value = step(this, material.uniforms.tC.value, c, own)
    }
    return Object.getPrototypeOf(this).pass.call(this, material, target)
  })
  mod.onOff(() => {
    if (!R) return
    for (const x of Object.values(R)) x?.dispose?.()
    R = null
  })
  // told before every picture
  return { begin(c, o) { camera = c; own = o } }
}
