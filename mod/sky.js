// Better Nachtbahn, the sky at dusk and by night. Every preset is painted by the shader below, no pictures are shipped. The game takes its
// reflections and its light from the same picture; haze and scenery light are set from it here, so everything fits together.
(() => {
  const NB = window.NB,
    W = 4096,
    H = 1024,
    U0 = 0.655,
    ROT = 0.605,
    clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  // zen/hor/glow: colour overhead, at the horizon, and round the sun; sun: colour, height (0 horizon, 1 overhead), disc size
  // cloud: cover, scale, dark colour, lit colour; veil: thin high cloud; star, milky: strength; seed: shape of the clouds
  const P = (NB.skyPresets = {
    golden: {
      n: 'Golden hour',
      zen: [0.09, 0.15, 0.32],
      hor: [0.5, 0.32, 0.2],
      glow: [2.3, 1.05, 0.3],
      sun: [7, 3.6, 1.2],
      el: 0.055,
      disc: 1,
      cloud: [0.5, 1.1],
      dark: [0.13, 0.1, 0.13],
      lit: [1.7, 0.92, 0.42],
      veil: 0.5,
      seed: 3,
    },
    pink: {
      n: 'Pink sunset',
      zen: [0.1, 0.11, 0.32],
      hor: [0.52, 0.25, 0.38],
      glow: [2.0, 0.62, 0.48],
      sun: [4.2, 1.5, 0.9],
      el: 0.02,
      disc: 0.6,
      cloud: [0.52, 1.3],
      dark: [0.2, 0.12, 0.24],
      lit: [1.5, 0.46, 0.52],
      veil: 0.8,
      seed: 11,
    },
    clear: {
      n: 'Clear day',
      zen: [0.1, 0.24, 0.62],
      hor: [0.55, 0.74, 0.95],
      glow: [1.1, 1.05, 0.95],
      sun: [8, 7.4, 6.4],
      el: 0.34,
      disc: 1,
      cloud: [0.33, 1.0],
      dark: [0.42, 0.48, 0.58],
      lit: [1.25, 1.25, 1.25],
      veil: 0.25,
      seed: 23,
    },
    overcast: {
      n: 'Overcast',
      zen: [0.24, 0.27, 0.31],
      hor: [0.46, 0.49, 0.53],
      glow: [0.6, 0.6, 0.6],
      sun: [0, 0, 0],
      el: 0.3,
      disc: 0,
      cloud: [0.98, 0.8],
      dark: [0.17, 0.19, 0.22],
      lit: [0.52, 0.55, 0.59],
      veil: 0,
      seed: 31,
    },
    storm: {
      n: 'Storm',
      zen: [0.05, 0.06, 0.08],
      hor: [0.24, 0.27, 0.27],
      glow: [0.7, 0.62, 0.42],
      sun: [0.5, 0.42, 0.28],
      el: 0.02,
      disc: 0,
      cloud: [0.9, 1.0],
      dark: [0.02, 0.026, 0.036],
      lit: [0.22, 0.25, 0.29],
      veil: 0,
      seed: 47,
    },
    sunrise: {
      n: 'Sunrise',
      zen: [0.15, 0.25, 0.46],
      hor: [0.6, 0.52, 0.52],
      glow: [2.1, 1.25, 0.62],
      sun: [6, 4, 2.2],
      el: 0.035,
      disc: 0.9,
      cloud: [0.24, 1.6],
      dark: [0.3, 0.29, 0.37],
      lit: [1.6, 1.05, 0.74],
      veil: 1,
      seed: 59,
    },
    blue: {
      n: 'Blue hour',
      zen: [0.02, 0.04, 0.125],
      hor: [0.1, 0.17, 0.33],
      glow: [0.62, 0.36, 0.27],
      sun: [0, 0, 0],
      el: 0.0,
      disc: 0,
      cloud: [0.34, 1.4],
      dark: [0.025, 0.036, 0.08],
      lit: [0.17, 0.15, 0.24],
      veil: 0.35,
      star: 0.35,
      seed: 67,
    },
    milky: {
      n: 'Milky Way',
      zen: [0.006, 0.01, 0.026],
      hor: [0.045, 0.062, 0.105],
      glow: [0.17, 0.125, 0.115],
      sun: [0, 0, 0],
      el: 0.0,
      disc: 0,
      cloud: [0.0, 1],
      dark: [0.01, 0.012, 0.02],
      lit: [0.03, 0.03, 0.05],
      veil: 0,
      star: 1,
      milky: 1,
      seed: 71,
    },
  });
  NB.skies = [['original', 'Original'], ...Object.entries(P).map(([k, p]) => [k, p.n]), ['custom', 'Custom']];

  const FS = `#version 300 es
  precision highp float;in vec2 v;out vec4 o;uniform vec3 zen,hor,glow,sun,dark,lit;uniform float el,disc,veil,star,milky,seed;uniform vec2 cloud;uniform int oct; // a count the compiler does not know keeps the loops short; unrolled they took seconds to build
  float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);
    f=f*f*f*(f*(f*6.-15.)+10.);
    return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);
    }
  float n3(vec3 p){vec3 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);
    }
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<oct;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
  float f3(vec3 p){float a=.5,s=0.;for(int i=0;i<oct-2;i++){s+=a*n3(p);p=p*2.03+5.1;a*=.5;}return s;}
  float cl(vec2 p){vec2 w=vec2(fb(p*.8+3.1),fb(p*.8+9.7));
    return .78*fb(p+1.4*(w-.5))+.22*(1.-abs(2.*fb(p*3.1+2.2*(w-.5))-1.));
    }
  // stars: one per cell of a cube around the eye, each with its own place, size and tint
  vec3 stars(vec3 d,float k,float cut){vec3 a=abs(d);
    float m=max(a.x,max(a.y,a.z));
    vec2 u=(m==a.x?d.zy/d.x:m==a.y?d.xz/d.y:d.xy/d.z)*k;
    float f=m==a.x?1.+step(0.,d.x):m==a.y?3.:5.+step(0.,d.z);
    vec2 i=floor(u);
    float r=h2(i+f*57.);
    if(r>cut)return vec3(0.);
    vec2 c=vec2(h2(i+f*13.+3.),h2(i+f*17.+8.))*.6+.2,q=fract(u)-c;
      float b=pow(h2(i+f*29.+5.),5.),t=h2(i+f*31.);
      return mix(vec3(1.,.80,.62),vec3(.72,.84,1.),t)*(.16+3.2*b)*exp(-dot(q,q)*mix(420.,150.,b));
      }
  void main(){
    float A=(v.x-${U0})*6.2831853,e=v.y,E=e*1.5707963;
      vec3 d=vec3(cos(E)*sin(A),sin(E),cos(E)*cos(A)),s=vec3(0.,sin(el*1.5707963),cos(el*1.5707963));
    float mu=dot(d,s),az=.5+.5*cos(A),mp=max(mu,0.);
    vec3 c=mix(hor,zen,pow(e,.48));c=mix(c,glow,exp(-e*7.)*pow(az,5.)*.92);
    c+=sun*(.035*pow(mp,6.)+.09*pow(mp,50.)+.10*pow(mp,400.));
    if(star>0.){float up=smoothstep(.02,.30,e);vec3 st=stars(d,95.,.16)+stars(d,210.,.10)*.6;
      if(milky>0.){vec3 pn=normalize(vec3(.86,-.30,.30));
        float b=dot(d,pn),w=f3(d*3.+2.),band=exp(-pow((b+(w-.5)*.22)/.20,2.)),dust=smoothstep(.40,.68,f3(d*5.5+9.))*exp(-pow((b+(w-.5)*.10)/.085,2.)),core=exp(-pow(b/.16,2.))*smoothstep(-.6,.9,d.z);
        float g=f3(d*9.+4.);
          c+=milky*up*(vec3(.125,.13,.18)*band*(.12+4.2*pow(g,2.6))+vec3(.26,.175,.125)*core*(.15+3.6*pow(g,2.6)))*(1.-.82*dust);
          st+=(stars(d,330.,.42)*1.1+stars(d,460.,.45)*.8)*band*(1.-.7*dust);
          }
      c+=st*star*up;}
    float far=smoothstep(.0,.13,d.y),hid=0.;
    if(veil>0.){vec2 p=d.xz/(d.y+.16);
      p=vec2(p.x*.55+p.y*.35,p.y*.16-p.x*.12)*2.6+seed;
      float q=smoothstep(.44,.86,cl(p));
      c=mix(c,mix(lit,c,.35)*(.75+.7*pow(mp,4.)),q*veil*.55*far);
      }
    if(cloud.x>0.){vec2 p=d.xz/(d.y+.10)*cloud.y*1.7+seed*3.7,sd=normalize(vec2(-d.x,s.z*1.2-d.z)+1e-4)*.20;
      float n=cl(p),t=mix(.80,.26,cloud.x),k=smoothstep(t,t+.13,n);
      if(k>0.){float a=cl(p+sd),b=cl(p+sd*2.4),l=clamp(.52+(n-a)*3.4+(n-b)*2.,0.,1.),thick=smoothstep(t+.05,t+.42,n);
        l=mix(l,l*.55,thick);
        vec3 q=mix(dark,lit,l*l*(3.-2.*l))*(.80+.45*fb(p*3.));
          q=mix(q,q*(.45+.75*az),.55);
          q+=sun*.16*pow(mp,9.)*(1.-thick);
          hid=k*far;
          c=mix(c,q,hid);
          }}
    c=max(c,0.);
      c=c/(1.+c*.22);
      if(disc>0.)c=mix(c,vec3(12.,11.,9.),disc*smoothstep(.99955,.99982,mu)*(1.-hid));
      c=min(c/(1.+c),vec3(.9));
      c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
      o=vec4(c+(h2(gl_FragCoord.xy)-.5)/255.,1.);
      }`;
  function render(p) {
    const t0 = performance.now();
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const g = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
    if (!g) throw new Error('no second WebGL picture');
    const pr = g.createProgram();
    for (const [t, s] of [
      [g.VERTEX_SHADER, '#version 300 es\nin vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}'],
      [g.FRAGMENT_SHADER, FS],
    ]) {
      const x = g.createShader(t);
      g.shaderSource(x, s);
      g.compileShader(x);
      if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x));
      g.attachShader(pr, x);
    }
    g.linkProgram(pr);
    g.useProgram(pr);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const a = g.getAttribLocation(pr, 'p');
    g.enableVertexAttribArray(a);
    g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    for (const k of ['zen', 'hor', 'glow', 'sun', 'dark', 'lit']) g.uniform3fv(g.getUniformLocation(pr, k), p[k]);
    for (const k of ['el', 'disc', 'veil', 'star', 'milky', 'seed']) g.uniform1f(g.getUniformLocation(pr, k), p[k] || 0);
    g.uniform2fv(g.getUniformLocation(pr, 'cloud'), p.cloud);
    g.uniform1i(g.getUniformLocation(pr, 'oct'), 8);
    g.viewport(0, 0, W, H);
    g.drawArrays(g.TRIANGLES, 0, 3);
    const out = flat(cv);
    out.getContext('2d').getImageData(0, 0, 1, 1);
    (NB.skyMs ||= []).push(Math.round(performance.now() - t0));
    g.getExtension('WEBGL_lose_context')?.loseContext();
    return out;
  }
  function flat(img, sx = 0, sy = 0, sw = img.width, sh = img.height) {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    c.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
    return c;
  }
  function turn(img, by) {
    const x = Math.round((((by % 1) + 1) % 1) * W);
    if (!x) return img;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    g.drawImage(img, x, 0);
    g.drawImage(img, x - W, 0);
    return c;
  }

  // what the picture says about the light: average of the whole, haze away from the sun, haze towards it, and where the sun is
  function read(img) {
    const w = 256,
      h = 64,
      c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    const lin = i => {
        const x = d[i] / 255,
          l = Math.min(0.9, x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
        return l / (1 - l);
      },
      at = (x, y) => {
        const i = ((h - 1 - y) * w + (((x % w) + w) % w)) * 4;
        return [lin(i), lin(i + 1), lin(i + 2)];
      };
    const mean = (x0, x1, y0, y1) => {
        const s = [0, 0, 0];
        let n = 0;
        for (let y = y0; y < y1; y++)
          for (let x = x0; x < x1; x++) {
            const q = at(x, y),
              k = Math.cos((((y + 0.5) / h) * Math.PI) / 2);
            n += k;
            for (let j = 0; j < 3; j++) s[j] += q[j] * k;
          }
        return s.map(v => v / n);
      },
      lum = q => 0.3 * q[0] + 0.6 * q[1] + 0.1 * q[2];
    let sun = 0,
      best = -1;
    for (let x = 0; x < w; x++) {
      const l = lum(mean(x - 5, x + 6, 0, 24));
      if (l > best) {
        best = l;
        sun = x;
      }
    }
    return {
      all: mean(0, w, 0, h),
      far: mean(sun + 40, sun + w - 40, 1, 7),
      near: mean(sun - 7, sun + 8, 1, 7),
      sun: (sun + 0.5) / w,
      lum,
    };
  }

  // ---- the player's own picture, kept in the game's own storage ----
  const db = () =>
    new Promise((ok, no) => {
      const r = indexedDB.open('nachtbahn.mod', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('sky');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
  const store = async (mode, f) => {
    const d = await db();
    try {
      return await new Promise((ok, no) => {
        const r = f(d.transaction('sky', mode).objectStore('sky'));
        r.onsuccess = () => ok(r.result);
        r.onerror = () => no(r.error);
      });
    } finally {
      d.close();
    }
  };
  NB.store = store;
  // a full 360 degree panorama is twice as wide as high: its upper half is the sky. A picture of four to one is the sky alone
  async function load(blob) {
    const b = await createImageBitmap(blob);
    if (b.width < 512 || b.width / b.height < 1.7) throw new Error('shape');
    const c = flat(b, 0, 0, b.width, b.width / b.height < 3 ? b.height / 2 : b.height);
    b.close();
    return c;
  }
  let own = null;
  NB.skyNote = 'No picture chosen yet.';
  NB.setSky = async (blob, name) => {
    try {
      own = await load(blob);
      await store('readwrite', s => s.put({ blob, name }, 'own'));
      NB.skyNote = `In use: ${name}.`;
      key = '';
    } catch (e) {
      NB.skyNote =
        e.message == 'shape'
          ? 'That is no 360 degree panorama. It must be at least 1.7 times as wide as high.'
          : 'That file could not be opened as a picture.';
    }
    NB.skySync();
  };
  NB.pickSky = () => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = 'image/jpeg,image/png,image/webp';
    i.onchange = () => i.files[0] && NB.setSky(i.files[0], i.files[0].name);
    i.click();
  };

  // ---- hand it to the game ----
  let tex = null,
    first = null,
    ref = null,
    key = '',
    lit = '',
    wait = 0,
    seen = '',
    night = false;
  const made = {};
  NB.skySync = () => {};
  function picture(id) {
    if (id == 'custom') return own;
    if (!P[id]) return first;
    if (made.id != id) {
      made.img = render(P[id]);
      made.id = id;
    }
    return made.img;
  }
  // ---- the chosen sky beside the settings, looking down the road; it shows the dusk sky after a night ride too ----
  let box = null;
  const RW = 960,
    RH = 480;
  NB.skyShow = (pg, k) => {
    const on = !!tex && /^nbSky/.test(k),
      dark = k == 'nbSkyN' || (k != 'nbSky' && night);
    if (!on) {
      box?.classList.remove('on');
      return;
    }
    if (!box) {
      const st = document.createElement('style');
      st.textContent =
        '#nbsky{position:absolute;top:14vh;left:calc(100% + 44px);width:min(860px,calc(90vw - 100% - 44px));display:none;margin:0;color:#dfe6ec;font-size:17px}#nbsky.on{display:block}#nbsky canvas{display:block;position:static;width:100%;height:auto;aspect-ratio:2/1;border-radius:4px;background:#0b0d10;box-shadow:0 8px 40px #000a}#nbsky figcaption{padding:10px 2px;text-shadow:0 1px 6px #000}@media (max-width:980px){#nbsky.on{display:none}}';
      document.head.append(st);
      box = document.createElement('figure');
      box.id = 'nbsky';
      box.innerHTML = `<canvas width="${RW}" height="${RH}"></canvas><figcaption></figcaption>`;
    }
    if (box.parentNode != pg) pg.append(box);
    box.classList.add('on');
    const s = NB.sky(dark),
      id = P[s.id] || s.id == 'custom' ? s.id : 'original',
      g = box.firstChild.getContext('2d'),
      note = box.lastChild;
    let img = null;
    try {
      img = picture(id);
    } catch {}
    note.textContent = img
      ? `${NB.skies.find(x => x[0] == id)[1]}, looking down the road`
      : id == 'custom'
        ? 'No picture chosen yet. Use Choose sky picture.'
        : 'No preview on this computer.';
    g.filter = 'none';
    g.fillStyle = '#0b0d10';
    g.fillRect(0, 0, RW, RH);
    if (!img) return;
    if (dark && id == 'original') {
      note.textContent = 'Original, the night sky of the game';
      const i = (NB.nightPic ||= Object.assign(new Image(), { src: '/ui/night.jpg' })),
        put = () => {
          const h = (i.width * RH) / RW;
          g.drawImage(i, 0, Math.max(0, (i.height - h) * 0.3), i.width, Math.min(h, i.height), 0, 0, RW, RH);
        };
      i.complete && i.width ? put() : (i.onload = () => NB.skyShow(pg, k));
      return;
    }
    const dim = dark ? clamp((0.06 / Math.max(0.001, read(img).lum(read(img).all))) ** 0.25, 0.5, 1) : 1;
    // 130 degrees wide, 58 high, the horizon near the bottom edge
    const iw = img.width,
      ih = img.height,
      w = (iw * 130) / 360,
      h = (ih * 58) / 90,
      up = (RH * 58) / 65,
      x = ((((ROT - s.turn) * iw - w / 2) % iw) + iw) % iw,
      a = Math.min(w, iw - x),
      cut = (a / w) * RW;
    g.filter = `brightness(${1.1 * s.gain * dim}) contrast(1.15) saturate(1.35)`;
    g.drawImage(img, x, ih - h, a, h, 0, 0, cut, up);
    if (a < w) g.drawImage(img, 0, ih - h, w - a, h, cut, 0, RW - cut, up);
    g.filter = 'none';
    const f = g.createLinearGradient(0, up - 14, 0, up + 6);
    f.addColorStop(0, '#0b0d1000');
    f.addColorStop(1, '#0b0d10');
    g.fillStyle = f;
    g.fillRect(0, up - 14, RW, 20);
    g.fillStyle = '#0b0d10';
    g.fillRect(0, up + 5, RW, RH);
  };
  function apply() {
    const s = NB.sky(night),
      v = NB.v,
      id = (s.id != 'custom' && !P[s.id]) || (s.id == 'custom' && !own) ? 'original' : s.id,
      by = night && id == 'original' ? 0 : s.turn,
      k = id + by + night;
    NB.skyErr = null;
    if (k != key) {
      let img = first;
      try {
        img = picture(id);
      } catch (e) {
        NB.skyErr = e.message;
      }
      ref ||= read(first);
      const r = img == first ? ref : read(img),
        L = ref.lum,
        C = (a, x, y) => a.map((q, i) => q * clamp(x[i] / Math.max(1e-4, y[i]), 0.02, 6));
      NB.skyRead = r;
      // photos come at any brightness: bring them near the light the game was made for
      const fit = id == 'custom' ? clamp((1.25 * L(ref.all)) / Math.max(1e-4, L(r.all)), 0.1, 4) : 1;
      NB.skyFit = fit;
      const lum = (L(r.all) * fit) / L(ref.all),
        l = r.all.map((x, i) => {
          const q = (x * fit) / ref.all[i];
          return clamp((q * 0.55 + lum * 0.45) ** 0.85, 0.06, 2.4);
        });
      v.nbA.value.set(
        ...C(
          [0.104, 0.119, 0.152],
          r.far.map(x => x * fit),
          ref.far,
        ),
      );
      const A = v.nbA.value.toArray(),
        n = r.near.map(x => x / Math.max(1e-4, L(r.near))),
        b = Math.max(1.15 * L(A), 0.3145 * clamp((L(r.near) * fit) / L(ref.near), 0.02, 2) ** 0.45);
      v.nbB.value.set(...(img == first ? [0.4, 0.285, 0.235] : n.map((x, i) => b * (0.75 * x + (0.25 * A[i]) / L(A)))));
      v.nbL.value.set(...(img == first ? [1, 1, 1] : l));
      const a = ((img == first ? U0 : r.sun) + by - ROT) * Math.PI * 2;
      v.nbD.value.set(Math.sin(a), -Math.cos(a));
      // by night the game is lit a hundred times darker: every sky is brought near that, bright ones stay a little brighter, and haze takes the colours of its horizon
      const n0 = night && img != first ? (0.008 * (L(r.all) / 0.056) ** 0.3) / Math.max(1e-4, L(r.all)) : 0;
      v.nbN.value = n0;
      if (n0) {
        v.nbA.value.set(...r.far.map(x => x * n0 * 0.6));
        v.nbB.value.set(...r.near.map(x => x * n0 * 0.7));
      }
      // the game's own warm sunlight turns into the colour of this sky near its sun
      const B = v.nbB.value.toArray(),
        own0 = night || img == first;
      v.nbO.value = own0 ? 0 : 1;
      v.nbW.value.set(...(own0 ? [1, 1, 1] : [0.4, 0.285, 0.235].map((x, i) => clamp(B[i] / L(B) / (x / 0.3145), 0.4, 1.8))));
      tex.image = turn(img, by);
      tex.needsUpdate = true;
      key = k;
    }
    v.nbG.value = s.gain * (night ? 1 : NB.skyFit || 1);
    // cars, rider and bike are lit by a small picture of the sky that the game makes once at the start. Night has its own lamps
    const now = key + v.nbG.value;
    if (!night && lit != now) {
      const t0 = performance.now();
      if (lit) NB.skyLight?.();
      lit = now;
      NB.skyLitMs = performance.now() - t0;
    }
  }
  NB.skyStart = async (t, isNight) => {
    tex = t;
    first = t.image;
    night = isNight;
    try {
      const o = await store('readonly', s => s.get('own'));
      if (o) {
        own = await load(o.blob);
        NB.skyNote = `In use: ${o.name}.`;
      }
    } catch {}
    apply();
  };
  NB.skyNight = e => {
    night = !!e;
    if (tex) apply();
  };
  // looked at with every picture; a new sky is painted when the choice has stood still for a moment
  NB.skyTick = () => {
    if (!tex) return;
    const s = NB.sky(night),
      now = s.id + s.turn + s.gain + !!own + key;
    if (now != seen) {
      seen = now;
      wait = performance.now() + 160;
    } else if (wait && performance.now() > wait) {
      wait = 0;
      apply();
      const n = NB.sky(night);
      seen = n.id + n.turn + n.gain + !!own + key;
    }
  };
})();
