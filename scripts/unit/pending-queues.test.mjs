// Admin review backlog (C26): the one "over 24 hours" rule and the one count
// over the four queues, read by the sidebar badge, the home banner and the
// verifications chip.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BACKLOG_MS,
  isOverBacklog,
  overdueCutoff,
} from "../../src/lib/admin/backlog.ts";
import { loadPendingQueueCounts } from "../../src/app/api/admin/listings/pending/count/queues.ts";

const NOW = Date.parse("2026-11-27T12:00:00Z");
const ago = (ms) => new Date(NOW - ms).toISOString();

test("isOverBacklog: strictly more than 24 hours", () => {
  assert.equal(BACKLOG_MS, 24 * 60 * 60 * 1000);
  assert.equal(isOverBacklog(ago(BACKLOG_MS), NOW), false);
  assert.equal(isOverBacklog(ago(BACKLOG_MS + 1), NOW), true);
  assert.equal(isOverBacklog(ago(24.5 * 60 * 60 * 1000), NOW), true);
  assert.equal(isOverBacklog(ago(60_000), NOW), false);
  assert.equal(isOverBacklog(null, NOW), false);
});

// A stand-in for the Supabase client that records each query.
function fakeDb(counts, failing) {
  const seen = [];
  return {
    seen,
    from(table) {
      const call = { table, filters: [] };
      seen.push(call);
      const query = {
        select(columns, options) {
          call.select = [columns, options];
          return query;
        },
        eq(column, value) {
          call.filters.push(["eq", column, value]);
          return query;
        },
        lt(column, value) {
          call.filters.push(["lt", column, value]);
          return query;
        },
        then(resolve) {
          resolve(
            table === failing
              ? { count: null, error: { message: "boom" } }
              : { count: counts[table], error: null },
          );
        },
      };
      return query;
    },
  };
}

const COUNTS = {
  properties: 3,
  services: 2,
  content_change_requests: 5,
  ownership_verifications: 1,
};

test("loadPendingQueueCounts: pending rows of all four queues, head counts", async () => {
  const db = fakeDb(COUNTS);
  assert.deepEqual(await loadPendingQueueCounts(db), {
    properties: 3,
    services: 2,
    changes: 5,
    ownership: 1,
  });
  assert.deepEqual(
    db.seen.map((c) => c.table),
    Object.keys(COUNTS),
  );
  for (const call of db.seen) {
    assert.deepEqual(call.select[1], { count: "exact", head: true });
    assert.deepEqual(call.filters, [["eq", "status", "pending"]]);
  }
});

test("loadPendingQueueCounts: overdue ones are those created over 24 h ago", async () => {
  const db = fakeDb(COUNTS);
  assert.equal(overdueCutoff(NOW), ago(BACKLOG_MS));
  await loadPendingQueueCounts(db, overdueCutoff(NOW));
  for (const call of db.seen) {
    assert.deepEqual(call.filters.at(-1), ["lt", "created_at", ago(BACKLOG_MS)]);
  }
});

test("loadPendingQueueCounts: a read error is thrown, never counted as 0", async () => {
  await assert.rejects(
    loadPendingQueueCounts(fakeDb(COUNTS, "ownership_verifications")),
    /boom/,
  );
});
