// Clothing: jacket, gloves and trousers of the rider. Only colours and cloth change, the shapes stay the game's own.
(() => {
  const G = () => NB.G,
    COL = {
      original: ['Original'],
      black: ['Black', '#121316'],
      grey: ['Grey', '#6d7178'],
      white: ['White', '#e9e9e6'],
      red: ['Red', '#c21a1a'],
      orange: ['Orange', '#f06a12'],
      yellow: ['Yellow', '#f2c511'],
      lime: ['Lime', '#a8e82c'],
      green: ['Green', '#2c6b3a'],
      blue: ['Blue', '#1f55d6'],
      navy: ['Navy', '#17264e'],
      purple: ['Purple', '#6c31c4'],
      pink: ['Pink', '#f0589c'],
      brown: ['Brown', '#5d3b23'],
      sand: ['Sand', '#c4aa7a'],
      own: ['Own colour'],
    },
    // the game's own colours, linear light
    BASE = { nbWJ: [0.08, 0.0815, 0.086], nbWJ2: [0.08, 0.0815, 0.086], nbWG: [0.0205, 0.021, 0.0225], nbWG2: [0.0205, 0.021, 0.0225], nbWT: [0.03, 0.04, 0.062] },
    PAT = [
      ['plain', 'Plain'],
      ['stripes', 'Stripes'],
      ['hoops', 'Hoops'],
      ['camo', 'Camo'],
      ['racing', 'Racing'],
    ],
    // cloth, pattern, jacket, second colour, gloves, their second colour, trousers
    FIT = {
      stealth: ['Stealth', 'leather', 'plain', 'black', 'black', 'black', 'grey', 'black'],
      racing: ['Racing', 'leather', 'racing', 'red', 'white', 'white', 'red', 'black'],
      neon: ['Neon', 'hoodie', 'stripes', 'black', 'lime', 'black', 'lime', 'black'],
      forest: ['Forest camo', 'hoodie', 'camo', 'green', 'sand', 'brown', 'black', 'brown'],
      polar: ['Polar', 'leather', 'racing', 'white', 'blue', 'blue', 'white', 'grey'],
      sunset: ['Sunset', 'hoodie', 'hoops', 'purple', 'orange', 'purple', 'orange', 'navy'],
    },
    PARTS = [
      ['nbWJ', 'Jacket colour', 'Main colour of the jacket.'],
      ['nbWJ2', 'Second jacket colour', 'Colour of the pattern.'],
      ['nbWG', 'Glove colour', 'Main colour of the gloves.'],
      ['nbWG2', 'Second glove colour', 'Colour of the fingers and the wrist.'],
      ['nbWT', 'Trouser colour', 'You see your legs only in a high wheelie.'],
    ],
    hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255),
    lin = h => hex(h).map(x => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)),
    css = l => '#' + l.map(x => Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0')).join(''),
    isHex = h => /^#[0-9a-f]{6}$/i.test(h);

  const cv = typeof document == 'undefined' ? null : Object.assign(document.createElement('canvas'), { width: 512, height: 512 });
  let tex = null,
    pic = null,
    seen = '',
    box = null,
    note = 'No picture chosen yet.';

  // what is worn now, whatever the settings say it is called
  const worn = () => {
    const g = G(),
      f = FIT[g.nbFit],
      own = g.nbFit == 'own',
      names = f ? f.slice(3) : null,
      w = { on: !!f || own, leather: (f ? f[1] : own && g.nbWCloth) == 'leather', pat: Math.max(0, PAT.findIndex(p => p[0] == (f ? f[2] : own ? g.nbWPat : ''))), pic: !!g.nbWPic && !!pic };
    PARTS.forEach(([k], i) => {
      const n = names ? names[i] : own ? g[k] : 'original',
        h = n == 'own' ? g[k + 'H'] : COL[n]?.[1];
      w[k] = isHex(h) ? lin(h) : BASE[k];
    });
    return w;
  };

  const u = {
    nbJ: { value: [...BASE.nbWJ, 0] }, // a: 1 when an outfit is chosen
    nbJ2: { value: [...BASE.nbWJ2] },
    nbG1: { value: [...BASE.nbWG, 0] },
    nbG2: { value: [...BASE.nbWG2] },
    nbT1: { value: [...BASE.nbWT, 0] },
    nbP: { value: [0, 0, 0, 0] }, // pattern, leather, picture
    tWr: { value: null },
  };

  const wear = (NB.wear = {
    u,
    worn,
    cv,
    // y: metres along the arm from the hand, a: once round the arm
    glsl: `
uniform vec4 nbJ,nbG1,nbT1,nbP;uniform vec3 nbJ2,nbG2;uniform sampler2D tWr;
float nbC=0.;
float nbCrease(vec3 r){float a=1.-abs(2.*n3(r*vec3(30.,30.,62.))-1.),b=1.-abs(2.*n3(r*vec3(85.,85.,130.)+5.)-1.);return -.0010*pow(a,5.)-.00030*pow(b,4.)+.00006*n3(r*900.);}
float nbBand(float x,float w,float f){return smoothstep(w+f,w-f,abs(x));}
vec3 nbJack(vec3 c,vec3 r,float a,float y,float cuff){
 /* the side of each sleeve that faces the rider, and the way round it */float sd=vO.x>0.?1.:-1.,d=(fract(a-(sd>0.?.47:.64)+.5)-.5)*sd,fa=max(fwidth(r.x)+fwidth(r.y),.0004)*3.,fy=max(fwidth(y),.0004);
 if(nbJ.a>.5){nbC=.85;c=nbJ.rgb;float m=0.;
  if(nbP.x>.5&&nbP.x<1.5)m=max(nbBand(d-.045,.02,fa),nbBand(d+.045,.02,fa));
  else if(nbP.x>1.5&&nbP.x<2.5)m=nbBand(fract(y/.05)-.5,.23,fy/.05);
  else if(nbP.x>2.5&&nbP.x<3.5){float q=n3(r*vec3(38.,38.,30.))*.65+n3(r*vec3(95.,95.,75.)+7.)*.35,s=n3(r*vec3(42.,42.,33.)+31.)*.65+n3(r*vec3(102.,102.,80.)+3.)*.35;c=mix(c,c*.32,smoothstep(.50,.53,s));m=smoothstep(.55,.58,q);}
  else if(nbP.x>3.5)m=max(nbBand(d,.085,fa)*(1.-nbBand(abs(d)-.052,.009,fa)),nbBand(y-.066,.012,fy));
  if(nbP.x>.5)m=max(m,smoothstep(cuff+fy,cuff-fy,y)*step(3.5,nbP.x));
  c=mix(c,nbJ2,m);}
 if(nbP.z>.5){vec2 q=vec2(d/.19,(y-.050)/.066)+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 t=texture2D(tWr,vec2(q.x,1.-q.y));nbC=max(nbC,t.a*.85);c=mix(c,pow(t.rgb/max(t.a,.01),vec3(2.2))*.8,t.a);}}
 return c;}
vec3 nbGlove(vec3 c,vec3 p){if(nbG1.a<.5)return c;return mix(nbG1.rgb,nbG2,max(smoothstep(-.021,-.018,p.y),smoothstep(-.056,-.059,p.y)))*1.1;}
`,
    // jacket, gloves and trousers for the other players, nine digits; empty: the original
    code(id = null) {
      const w = id ? null : worn(),
        c = id ? FIT[id].slice(3).map(n => lin(COL[n][1])) : PARTS.map(([k]) => w[k]);
      return id || w.on ? [0, 2, 4].map(i => [1, 3, 5].map(j => css(c[i])[j]).join('')).join('') : '';
    },
    check: c => (typeof c == 'string' && /^[0-9a-f]{9}$/.test(c) ? c : ''),
    random: () => {
      const l = Object.keys(FIT);
      return wear.code(l[Math.floor(Math.random() * l.length)]);
    },
    // paints another rider. Its body is the last part of the model: back, helmet, visor, arms, gloves, legs, boots
    body(g, code) {
      const at = g.attributes.color,
        d = g.userData,
        base = d.base?.c || (d.nbBase ||= at.array.slice());
      if (!d.nbRuns) {
        const same = (i, j) => [0, 1, 2].every(k => Math.abs(base[i * 3 + k] - base[j * 3 + k]) < 2e-4),
          is = (i, c) => c.every((v, k) => Math.abs(base[i * 3 + k] - v) < 2e-4),
          runs = [];
        let h = 0;
        while (h < at.count && !is(h, [0.016, 0.019, 0.025])) h++;
        for (let i = h; i < at.count; ) {
          let j = i;
          while (j < at.count && same(i, j)) j++;
          runs.push([i, j]);
          i = j;
        }
        let b = h;
        while (b > 0 && h - b < 325 && same(b - 1, h - 1)) b--;
        d.nbRuns = runs.length >= 6 ? [[[b, h], runs[2]], [runs[3]], [runs[4]]] : [];
      }
      const c = wear.check(code);
      d.nbRuns.forEach((l, p) => {
        const q = c && lin('#' + [...c.slice(p * 3, p * 3 + 3)].map(x => x + x).join(''));
        for (const [a, b] of l) for (let i = a * 3; i < b * 3; i++) at.array[i] = q ? q[i % 3] : base[i];
      });
      at.needsUpdate = true;
    },
    // the game hands over its kind of picture
    start(T) {
      if (cv) u.tWr.value = tex = new T(cv);
    },
    tick() {
      const g = G(),
        k = [g.nbFit, g.nbWCloth, g.nbWPat, g.nbWPic, !!pic, ...PARTS.flatMap(([p]) => [g[p], g[p + 'H']])].join();
      if (k == seen) return;
      seen = k;
      const w = worn(),
        on = w.on ? 1 : 0;
      u.nbJ.value = [...w.nbWJ, on];
      u.nbJ2.value = w.nbWJ2;
      u.nbG1.value = [...w.nbWG, on];
      u.nbG2.value = w.nbWG2;
      u.nbT1.value = [...w.nbWT, on];
      u.nbP.value = [w.on ? w.pat : 0, w.leather ? 1 : 0, w.pic ? 1 : 0, 0];
    },
    async load(blob, name) {
      const b = await createImageBitmap(blob),
        s = 496 / Math.max(b.width, b.height),
        c = cv.getContext('2d');
      c.clearRect(0, 0, 512, 512);
      c.drawImage(b, 256 - (b.width * s) / 2, 256 - (b.height * s) / 2, b.width * s, b.height * s);
      b.close();
      pic = cv;
      if (tex) tex.needsUpdate = true;
      note = `In use: ${name}.`;
    },
    pick() {
      const i = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/jpeg,image/png,image/webp' });
      i.onchange = async () => {
        const f = i.files[0];
        if (!f) return;
        try {
          await wear.load(f, f.name);
          await NB.store('readwrite', s => s.put({ blob: f, name: f.name }, 'wear'));
          G().nbWPic = true;
          NB.save();
        } catch {
          note = 'That file could not be opened as a picture.';
        }
        NB.skySync();
      };
      i.click();
    },
    // the colour window of Windows
    colour(k) {
      const g = G(),
        i = Object.assign(document.createElement('input'), { type: 'color', value: isHex(g[k + 'H']) ? g[k + 'H'] : '#c21a1a' });
      i.style.cssText = 'position:fixed;left:55vw;top:40vh;width:1px;height:1px;opacity:0';
      document.body.append(i);
      i.oninput = () => {
        g[k + 'H'] = i.value;
        NB.save();
        wear.draw();
      };
      i.onchange = () => i.remove();
      i.click();
    },
    rows() {
      const own = () => G().nbFit == 'own',
        cols = Object.entries(COL).map(([k, [n]]) => [k, n]);
      return [
        { t: 'head', n: 'Clothing' },
        { k: 'nbFit', t: 'pick', n: 'Outfit', o: () => [['original', 'Original'], ...Object.entries(FIT).map(([k, [n]]) => [k, n]), ['own', 'My own']], d: () => 'What you wear on the bike. My own lets you choose every part yourself.' },
        { k: 'nbWCloth', t: 'pick', n: 'Jacket', if: own, o: () => [['hoodie', 'Hoodie'], ['leather', 'Leather']], d: () => 'Soft cotton, or leather that shines a little.' },
        { k: 'nbWPat', t: 'pick', n: 'Pattern', if: own, o: () => PAT, d: () => 'Pattern on the jacket, in the second jacket colour.' },
        ...PARTS.flatMap(([k, n, d]) => [
          { k, t: 'pick', n, if: own, o: () => cols, d: () => d },
          { k: k + 'C', t: 'act', n: `Choose ${n.toLowerCase()}`, if: () => own() && G()[k] == 'own', d: () => 'Opens a window with every colour.', f: () => wear.colour(k) },
        ]),
        { k: 'nbWPic', t: 'flag', n: 'Picture on the sleeves', d: () => 'Your own picture on both forearms, with every outfit. ' + note },
        { k: 'nbWFile', t: 'act', n: 'Choose sleeve picture', if: () => !!G().nbWPic, d: () => 'JPG, PNG or WebP. A PNG may be see-through. ' + note, f: () => wear.pick() },
      ];
    },
    show(pg, k) {
      if (!/^nb(Fit|W)/.test(k)) return box?.classList.remove('on');
      if (!box) {
        const st = document.createElement('style');
        st.textContent =
          '#nbwear{position:absolute;top:12vh;left:calc(100% + 44px);width:min(560px,calc(90vw - 100% - 44px));display:none;margin:0;color:#dfe6ec;font-size:17px}#nbwear.on{display:block}#nbwear canvas{display:block;position:static;width:100%;height:auto;aspect-ratio:8/9;max-height:72vh;object-fit:contain}#nbwear figcaption{padding:10px 2px;text-align:center;text-shadow:0 1px 6px #000}@media (max-width:980px){#nbwear.on{display:none}}';
        document.head.append(st);
        box = Object.assign(document.createElement('figure'), { id: 'nbwear', innerHTML: '<canvas width="960" height="1080"></canvas><figcaption></figcaption>' });
      }
      if (box.parentNode != pg) pg.append(box);
      box.classList.add('on');
      wear.draw();
    },
    // a flat drawing of the outfit: jacket, gloves, trousers
    draw() {
      if (!box) return;
      const c = box.firstChild.getContext('2d'),
        w = worn(),
        C = Object.fromEntries(PARTS.map(([k]) => [k, css(w[k])])),
        P = PAT[w.on ? w.pat : 0][0];
      box.lastChild.textContent = FIT[G().nbFit]?.[0] || (w.on ? 'My own' : 'Original');
      c.clearRect(0, 0, 960, 1080);
      c.lineJoin = 'round';
      const shape = (pts, close = true) => {
          const p = new Path2D();
          pts.forEach((q, i) => (q.length == 2 ? p[i ? 'lineTo' : 'moveTo'](...q) : p.bezierCurveTo(...q)));
          if (close) p.closePath();
          return p;
        },
        mirror = f => {
          f();
          c.save();
          c.translate(960, 0);
          c.scale(-1, 1);
          f(true);
          c.restore();
        },
        fold = (p, k = 1) => {
          c.save();
          c.clip(p);
          const g = c.createLinearGradient(0, 0, 960, 0);
          [[0, 0.45], [0.3, 0], [0.42, 0.1], [0.5, 0.28], [0.58, 0.1], [0.7, 0], [1, 0.45]].forEach(([x, a]) => g.addColorStop(x, `rgba(0,0,0,${a * k})`));
          c.fillStyle = g;
          c.fillRect(0, 0, 960, 1080);
          c.restore();
          c.strokeStyle = '#0009';
          c.lineWidth = 4;
          c.stroke(p);
        };
      // trousers
      const legs = shape([[330, 640], [630, 640], [668, 1060], [520, 1060], [480, 760], [440, 1060], [292, 1060]]);
      c.fillStyle = C.nbWT;
      c.fill(legs);
      fold(legs);
      // sleeves, body, collar
      const arm = shape([[352, 150], [250, 170, 210, 220, 190, 300], [100, 640], [196, 668], [330, 330]]),
        body = shape([[400, 120], [560, 120], [640, 160], [660, 420, 650, 560, 652, 680], [308, 680], [310, 560, 300, 420, 320, 160]]),
        paint = (p, sleeve) => {
          c.save();
          c.clip(p);
          c.fillStyle = C.nbWJ;
          c.fillRect(0, 0, 960, 1080);
          c.fillStyle = C.nbWJ2;
          if (sleeve) {
            c.translate(270, 170);
            c.rotate(0.262);
          }
          const x = sleeve ? 0 : 480,
            y = sleeve ? 0 : 120;
          if (P == 'stripes') for (const o of [-24, 10]) c.fillRect(x + (sleeve ? o - 10 : o * 1.4), y - 60, sleeve ? 18 : 22, 700);
          if (P == 'hoops') for (let i = -1; i < 9; i++) c.fillRect(-300, y + i * 84, 1600, 40);
          if (P == 'racing') {
            if (sleeve) {
              c.fillRect(-32, -60, 48, 700);
              c.fillRect(-200, 400, 500, 120);
              c.fillStyle = C.nbWJ;
              c.fillRect(-20, -60, 6, 460);
              c.fillRect(-2, -60, 6, 460);
            } else c.fillRect(0, 300, 960, 90);
          }
          if (P == 'camo') {
            let s = 7;
            const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
            for (let i = 0; i < 150; i++) {
              c.fillStyle = i % 2 ? C.nbWJ2 : css(w.nbWJ.map(v => v * 0.32));
              c.beginPath();
              c.ellipse(r() * 960 - (sleeve ? 300 : 0), r() * 720, 24 + r() * 40, 12 + r() * 18, r() * 3, 0, 7);
              c.fill();
            }
          }
          if (sleeve && w.pic) c.drawImage(cv, -66, 290, 116, 116);
          if (w.leather) {
            const g = c.createLinearGradient(sleeve ? -70 : 300, 0, sleeve ? 70 : 660, 0);
            [[0.2, 0], [0.36, 0.2], [0.5, 0], [0.7, 0.13], [0.85, 0]].forEach(([q, a]) => g.addColorStop(q, `rgba(255,255,255,${a})`));
            c.fillStyle = g;
            c.fillRect(-400, -100, 1600, 1000);
          }
          c.restore();
          fold(p, w.leather ? 1.1 : 0.9);
        };
      // the other arm is the same drawing; the picture on it stays readable
      paint(arm, true);
      c.save();
      c.translate(960, 0);
      c.scale(-1, 1);
      paint(arm, true);
      if (w.pic) {
        c.clip(arm);
        c.translate(270, 170);
        c.rotate(0.262);
        c.translate(-8, 0);
        c.save();
        c.beginPath();
        c.rect(-58, 290, 116, 116);
        c.clip();
        c.fillStyle = C.nbWJ;
        c.fillRect(-58, 290, 116, 116);
        c.scale(-1, 1);
        c.drawImage(cv, -58, 290, 116, 116);
        c.restore();
      }
      c.restore();
      paint(body, false);
      c.strokeStyle = '#000a';
      c.lineWidth = 5;
      c.stroke(shape([[480, 150], [480, 680]], false));
      const neck = w.leather ? shape([[400, 120], [430, 84], [530, 84], [560, 120], [520, 168, 440, 168, 400, 120]]) : shape([[372, 138], [370, 40, 590, 40, 588, 138], [540, 210, 420, 210, 372, 138]]);
      c.fillStyle = C.nbWJ;
      c.fill(neck);
      fold(neck, 1.3);
      // gloves
      mirror(() => {
        const palm = shape([[98, 650], [198, 676], [190, 770], [92, 752]]),
          fing = shape([[92, 748], [190, 766], [186, 830, 160, 862, 126, 852], [92, 846, 78, 800, 92, 748]]);
        c.fillStyle = C.nbWG;
        c.fill(palm);
        c.fillStyle = C.nbWG2;
        c.fill(fing);
        c.strokeStyle = '#0009';
        c.lineWidth = 4;
        c.stroke(palm);
        c.stroke(fing);
      });
    },
  });
  if (cv)
    NB.store?.('readonly', s => s.get('wear'))
      .then(o => o && wear.load(o.blob, o.name))
      .catch(() => {});
})();
