import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchAllRows } from "../../src/lib/data/fetchAllRows.ts";

// A source that answers like the API: at most `cap` rows of the asked range.
function source(total, cap) {
  const rows = Array.from({ length: total }, (_, i) => i);
  const starts = [];
  const page = async (from, to) => {
    starts.push(from);
    return {
      data: rows.slice(from, Math.min(to + 1, from + cap)),
      error: null,
    };
  };
  return { rows, starts, page };
}

for (const [name, total, cap] of [
  ["no rows", 0, 1000],
  ["fewer rows than one answer holds", 112, 1000],
  ["exactly one full answer", 1000, 1000],
  ["an exact multiple of the cap", 2000, 1000],
  ["more than two answers", 2500, 1000],
  ["an API cap below the batch size", 250, 100],
]) {
  test(`reads every row: ${name}`, async () => {
    const { rows, page } = source(total, cap);
    assert.deepEqual(await fetchAllRows(page), rows);
  });
}

test("each batch starts after the rows that arrived, until one is empty", async () => {
  const { starts, page } = source(250, 100);
  await fetchAllRows(page);
  assert.deepEqual(starts, [0, 100, 200, 250]);
});

test("a failed batch throws instead of returning a short list", async () => {
  const error = new Error("boom");
  let calls = 0;
  const page = async () =>
    ++calls === 1 ? { data: [1], error: null } : { data: null, error };
  await assert.rejects(fetchAllRows(page), error);
});
