// With VSync off the modded game stutters: its own frame pacer is never told there that VSync is off (game 1.7.0),
// so it hands the graphics card more pictures than it can take. This finds out and tells it. Nothing else is touched.
export { smooth }

// gaps: milliseconds between the beats of the browser. With VSync each is one, two or three beats of the monitor, without it they are anything.
function uneven(gaps) {
  const beat = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 10)]
  if (beat < 1.8) return true // no monitor is that fast
  const fitting = gaps.filter(gap => Math.abs(gap / beat - Math.round(gap / beat)) < 0.2)
  return fitting.length < gaps.length * 0.8
}

function smooth(game, mod) {
  let pacer
  try { pacer = game.get('main.pace') } catch { return }
  // known: the game has told it about the monitor after all, then there is nothing to do
  if (!pacer || pacer.free !== false || pacer.known || !Array.isArray(pacer.hz)) return
  let found = 0
  game.every(0.5, () => {
    if (pacer.free || pacer.hz.length < 40) return
    found = uneven(pacer.hz) ? found + 1 : 0
    pacer.hz.length = 0 // the next look gets fresh ones
    if (found === 3) pacer.free = true
  })
  mod.onOff(() => { pacer.free = false })
}
