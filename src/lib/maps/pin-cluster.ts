// Which listings a map draws as one count bubble instead of one marker each
// (C67). Zoomed out, a whole town is a few pixels wide, so 130 listings would
// otherwise be 130 markers pushed apart across kilometres of map that they are
// not on; a bubble at their true centre says the same thing truthfully, and
// zooming in splits it. MapboxCanvas projects every pin to screen pixels, asks
// for the groups here, draws a bubble for each group of two or more and hands
// the rest (and the bubbles) to pin-layout.ts.
//
// Pure and dependency-free so scripts/unit can import it directly.

export interface ClusterPin {
  /** Projected screen position of the listing's true point, in px. */
  x: number;
  y: number;
  /** Lower ranks seed their group first (pinRank): the premium pins lead. */
  rank: number;
  /** Never merged into a group: a VIP pin, the selected one. */
  solo?: boolean;
}

/** Pins whose true points are this close on screen (px) share a bubble. */
export const CLUSTER_RADIUS = 44;

/**
 * Below this zoom crowded pins merge. From it on every listing is its own
 * marker again (the pills and dots of pin-layout.ts): listings that share one
 * point, such as a building's, can never be told apart by zooming, so merging
 * must stop somewhere. 14 because the real catalogue (138 listings in about
 * 8 km, 2026-12-02) still lays out as pills there, with next to no dot far from
 * its listing; at 13 and below a third to two thirds of it would be dots.
 */
export const CLUSTER_MAX_ZOOM = 14;

/**
 * A bubble's placement rank (pin-layout.ts: lower goes first): after the VIP
 * pills (pinRank 0-3), which never join a bubble, and before every plain pill
 * (4 and 5), so a bubble keeps its spot and a pill steps aside.
 */
export const CLUSTER_RANK = 3.5;

/**
 * The pins as groups of indexes, every index in exactly one group, in the order
 * their seeds rank. A group of one is a single marker; a larger one is a
 * bubble. Each group's seed is its best-ranked pin and its members all lie
 * within `radius` of that seed, so a group never spreads wider than a bubble's
 * reach. Deterministic.
 */
export function clusterPins(
  pins: ClusterPin[],
  radius: number = CLUSTER_RADIUS,
): number[][] {
  const order = pins
    .map((_, i) => i)
    .sort((a, b) => pins[a].rank - pins[b].rank || a - b);

  // A grid with `radius`-sized cells: a pin's neighbours are in the 3x3 cells
  // around it, so this stays linear however many listings there are.
  const cell = (v: number) => Math.floor(v / radius);
  const grid = new Map<string, number[]>();
  pins.forEach((pin, i) => {
    if (pin.solo) return;
    const key = `${cell(pin.x)},${cell(pin.y)}`;
    const bucket = grid.get(key);
    if (bucket) bucket.push(i);
    else grid.set(key, [i]);
  });

  const taken = new Set<number>();
  const groups: number[][] = [];
  for (const seed of order) {
    if (taken.has(seed)) continue;
    taken.add(seed);
    const group = [seed];
    if (!pins[seed].solo) {
      const cx = cell(pins[seed].x);
      const cy = cell(pins[seed].y);
      for (let gx = cx - 1; gx <= cx + 1; gx++) {
        for (let gy = cy - 1; gy <= cy + 1; gy++) {
          for (const j of grid.get(`${gx},${gy}`) ?? []) {
            if (
              taken.has(j) ||
              Math.hypot(pins[j].x - pins[seed].x, pins[j].y - pins[seed].y) >
                radius
            ) {
              continue;
            }
            taken.add(j);
            group.push(j);
          }
        }
      }
      // Members in the order the list gave them, whatever the grid visited.
      group.sort((a, b) => a - b);
    }
    groups.push(group);
  }
  return groups;
}
