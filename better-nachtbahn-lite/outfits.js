// Clothes for the rider: sleeves and gloves are painted here, onto the places the game keeps for pictures of clothes.
export { outfits, outfitNames, patternNames, clothesOf }

const OUTFITS = {
  // pattern, sleeve, second colour, glove, second colour
  'Stealth': ['Plain', '#121316', '#121316', '#121316', '#3a3d42'],
  'Racing': ['Racing', '#c21a1a', '#e9e9e6', '#e9e9e6', '#c21a1a'],
  'Neon': ['Stripes', '#121316', '#a8e82c', '#121316', '#a8e82c'],
  'Forest camo': ['Camo', '#2c6b3a', '#c4aa7a', '#5d3b23', '#121316'],
  'Polar': ['Racing', '#e9e9e6', '#1f55d6', '#1f55d6', '#e9e9e6'],
  'Sunset': ['Hoops', '#6c31c4', '#f06a12', '#6c31c4', '#f06a12']
}

const outfitNames = ['Original', ...Object.keys(OUTFITS), 'Own colours']
const patternNames = ['Plain', 'Stripes', 'Hoops', 'Camo', 'Racing']

// the colours of jacket and gloves for the rider seen from outside
function clothesOf(set) {
  const o = set.outfit === 'Own colours' ? [0, set.sleeve, 0, set.glove] : OUTFITS[set.outfit]
  return o ? { jacket: o[1], glove: o[3] } : null
}

// always the same dice, so that a pattern looks the same after every start
function dice(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

// One sleeve is 1024 x 1024 points: the shoulder at the top, the cuff at the bottom, the middle faces up.
function paintSleeve(g, left, pattern, first, second) {
  const middle = left + 512
  g.fillStyle = first
  g.fillRect(left, 0, 1024, 1024)
  g.save()
  g.beginPath()
  g.rect(left, 0, 1024, 1024)
  g.clip()
  g.fillStyle = second
  if (pattern === 'Stripes') {
    g.fillRect(middle - 110, 0, 60, 1024)
    g.fillRect(middle + 50, 0, 60, 1024)
  }
  if (pattern === 'Hoops') for (let y = 40; y < 1024; y += 150) g.fillRect(left, y, 1024, 70)
  if (pattern === 'Racing') {
    g.fillRect(middle - 130, 0, 260, 1024)
    g.fillRect(left, 940, 1024, 84)
    g.fillStyle = first
    g.fillRect(middle - 95, 0, 22, 940)
    g.fillRect(middle + 73, 0, 22, 940)
  }
  if (pattern === 'Camo') {
    const roll = dice(left + 77)
    for (let i = 0; i < 150; i++) {
      g.fillStyle = i % 3 === 0 ? second : i % 3 === 1 ? '#10140f' : first
      const x = left + roll() * 1024
      const y = roll() * 1024
      g.beginPath()
      for (let k = 0; k < 4; k++) g.ellipse(x + roll() * 90, y + roll() * 60, 25 + roll() * 45, 15 + roll() * 28, roll() * 3, 0, 7)
      g.fill()
    }
  }
  g.restore()
}

function paintGloves(g, first, second) {
  g.fillStyle = first
  g.fillRect(0, 0, 2048, 1024)
  g.fillStyle = second
  g.fillRect(0, 0, 2048, 215)      // the ends of the fingers
  g.fillRect(0, 700, 2048, 324)    // the wrist
}

function outfits(game, mod, set) {
  const { CanvasTexture, SRGBColorSpace } = game.three
  const places = game.get('skinu.SK')
  const original = { hoodie: places.hoodie.t.value, gloves: places.gloves.t.value }
  const mine = {}

  function sheet(part) {
    if (mine[part]) return mine[part]
    const canvas = document.createElement('canvas')
    canvas.width = 2048
    canvas.height = 1024
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8
    return mine[part] = { g: canvas.getContext('2d'), texture }
  }

  function wear(part, texture) {
    places[part].t.value = texture
    game.get('skinu.skinOn')(part, !!texture)
  }

  function dress() {
    const own = [set.pattern, set.sleeve, set.sleeve2, set.glove, set.glove2]
    const outfit = set.outfit === 'Own colours' ? own : OUTFITS[set.outfit]
    if (!outfit) return undress()
    const [pattern, sleeve, sleeve2, glove, glove2] = outfit
    const arms = sheet('hoodie')
    const hands = sheet('gloves')
    paintSleeve(arms.g, 0, pattern, sleeve, sleeve2)
    paintSleeve(arms.g, 1024, pattern, sleeve, sleeve2)
    paintGloves(hands.g, glove, glove2)
    arms.texture.needsUpdate = hands.texture.needsUpdate = true
    wear('hoodie', arms.texture)
    wear('gloves', hands.texture)
  }

  function undress() {
    wear('hoodie', original.hoodie)
    wear('gloves', original.gloves)
  }

  let worn = 'Original'
  game.on('before', () => {
    const wish = set.outfit === 'Own colours'
      ? [set.pattern, set.sleeve, set.sleeve2, set.glove, set.glove2].join()
      : set.outfit
    if (wish === worn) return
    worn = wish
    dress()
  })
  mod.onOff(() => {
    undress()
    for (const part in mine) mine[part].texture.dispose()
  })
}
