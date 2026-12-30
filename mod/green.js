// Foliage: more of the game's own trees, bushes and grass beside the road. The game grows woods in some places and
// leaves others open; here the open places get plants as well. Only the picture changes, never the road or the traffic.
{
  const LEVELS = {
    more: { thick: 1.5, trees: 5, bushes: 16, grass: 30, deep: 34 },
    dense: { thick: 2.2, trees: 13, bushes: 34, grass: 60, deep: 42 },
    jungle: { thick: 3, trees: 26, bushes: 60, grass: 110, deep: 48 },
  };
  const level = () => LEVELS[NB.G?.nbGreen];
  NB.green = {
    // how much thicker the game's own woods grow
    thick: () => level()?.thick || 1,
    // one piece of road, 50 m from `from`: tree, bush, tuft and dice are the game's own functions, edge(s) is the right road edge
    plant(from, { tree, bush, tuft, dice, edge }) {
      const v = level();
      if (!v) return;
      for (const side of [1, -1]) {
        const id = side > 0 ? 300 : 400;
        const at = (s, d) => (side > 0 ? edge(s) + d : -16.5 - d);
        for (let i = 0; i < v.trees; i++) {
          const s = from + ((i + dice(i, id)) * 50) / v.trees;
          const d = dice(i, id + 1) ** 1.4 * v.deep;
          tree(s, at(s, 7 + d), 6 + 9 * dice(i, id + 2), i & 3, at(s, 5.5), side, 0.04, 1.08 - (0.5 * d) / v.deep);
        }
        for (let i = 0; i < v.bushes; i++) {
          const s = from + ((i + dice(i, id + 10)) * 50) / v.bushes;
          const d = dice(i, id + 11) ** 1.6 * 14;
          bush(s, at(s, 4.6 + d), 1 + 2.2 * dice(i, id + 12) * dice(i, id + 13) + 0.04 * d, at(s, 4), side, 1.1 - 0.02 * d);
        }
        for (let i = 0; i < v.grass; i++) {
          const s = from + ((i + dice(i, id + 20)) * 50) / v.grass;
          tuft(s, at(s, 2.6 + 7 * dice(i, id + 21) ** 1.5), 0.45 + 0.6 * dice(i, id + 22), 8);
        }
      }
    },
  };
}
