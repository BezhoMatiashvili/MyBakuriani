import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CLUSTER_MAX_ZOOM,
  CLUSTER_RADIUS,
  CLUSTER_RANK,
  clusterPins,
} from "../../src/lib/maps/pin-cluster.ts";
import { layoutPins, pinRank } from "../../src/lib/maps/pin-layout.ts";

// Zoomed out, a town is a few pixels wide: pins that close merge into one
// count bubble instead of being spread over map they are not on (C67).

const pin = (x, y, rank = 4, solo = false) => ({ x, y, rank, solo });

test("far-apart pins stay single, in order", () => {
  const groups = clusterPins([pin(0, 0), pin(200, 0), pin(0, 200)]);
  assert.deepEqual(groups, [[0], [1], [2]]);
});

test("pins within the radius share one group, every pin in exactly one", () => {
  const pins = [pin(0, 0), pin(10, 10), pin(300, 300), pin(20, 0), pin(305, 300)];
  const groups = clusterPins(pins);
  assert.deepEqual(groups, [[0, 1, 3], [2, 4]]);
  assert.deepEqual(groups.flat().sort(), [0, 1, 2, 3, 4]);
});

test("listings on one point always merge, however far you zoom in", () => {
  const same = Array.from({ length: 6 }, () => pin(120, 80));
  assert.deepEqual(clusterPins(same), [[0, 1, 2, 3, 4, 5]]);
});

test("a pin just past the radius is not taken, one just inside is", () => {
  assert.deepEqual(clusterPins([pin(0, 0), pin(CLUSTER_RADIUS + 1, 0)]), [[0], [1]]);
  assert.deepEqual(clusterPins([pin(0, 0), pin(CLUSTER_RADIUS - 1, 0)]), [[0, 1]]);
});

test("neighbours are found across a grid cell border", () => {
  // -1 and +1 sit in different cells but 2px apart.
  assert.deepEqual(clusterPins([pin(-1, -1), pin(1, 1)]), [[0, 1]]);
  assert.deepEqual(
    clusterPins([pin(CLUSTER_RADIUS - 1, 5), pin(CLUSTER_RADIUS + 3, 5)]),
    [[0, 1]],
  );
});

test("a solo pin (VIP, the selected one) is never merged, and takes no one with it", () => {
  const groups = clusterPins([pin(0, 0, 0, true), pin(5, 5), pin(8, 0), pin(6, 6, 1, true)]);
  assert.deepEqual(groups, [[0], [3], [1, 2]]);
});

test("the best-ranked pin seeds its group; the others follow the list's order", () => {
  // Reach is measured from the seed: seeded by the middle pin (rank 4), both
  // ends (30px away) are in; seeded by the first, the third (60px) is not.
  const middleSeeds = clusterPins([pin(0, 0, 5), pin(30, 0, 4), pin(60, 0, 5)]);
  assert.deepEqual(middleSeeds, [[0, 1, 2]]);
  const firstSeeds = clusterPins([pin(0, 0, 4), pin(30, 0, 5), pin(60, 0, 5)]);
  assert.deepEqual(firstSeeds, [[0, 1], [2]]);
});

test("deterministic, and the same however the pins are listed in the grid", () => {
  const pins = Array.from({ length: 60 }, (_, i) =>
    pin((i * 37) % 400, (i * 91) % 500, 4 + (i % 2)),
  );
  assert.deepEqual(clusterPins(pins), clusterPins(pins));
  assert.equal(clusterPins(pins).flat().length, pins.length);
});

test("no pins, no groups", () => {
  assert.deepEqual(clusterPins([]), []);
});

test("a bubble's rank sits between VIP pills and plain ones", () => {
  const vip = pinRank({ isVip: true, approximate: true });
  const plain = pinRank({});
  assert.ok(vip < CLUSTER_RANK && CLUSTER_RANK < plain);
});

test("crowded: one bubble beats a hundred dots", () => {
  // 130 listings on 4 spots in a 400x600 frame: every one a marker would spill
  // dots over the whole frame; merged there are four bubbles.
  const spots = [[100, 100], [110, 130], [300, 400], [320, 410]];
  const pins = Array.from({ length: 130 }, (_, i) => pin(...spots[i % 4], 4));
  const groups = clusterPins(pins);
  assert.equal(groups.length, 2);
  const boxes = groups.map((g) => {
    const x = g.reduce((s, i) => s + pins[i].x, 0) / g.length;
    const y = g.reduce((s, i) => s + pins[i].y, 0) / g.length;
    return { x, y, w: 44, h: 44, rank: CLUSTER_RANK };
  });
  const placed = layoutPins(boxes, { width: 400, height: 600 });
  assert.ok(placed.every((p) => !p.dot), "every bubble fits as a bubble");
  assert.ok(placed.every((p) => Math.hypot(p.dx, p.dy) < 60));
});

test("merging stops at a zoom where pills still fit", () => {
  assert.ok(CLUSTER_MAX_ZOOM >= 13 && CLUSTER_MAX_ZOOM <= 15);
});
