import { test } from "node:test";
import assert from "node:assert/strict";
import { withoutMissingProfile } from "../../src/lib/auth/missing-profile.ts";

// PostgREST's answer for a page view by an account with no profiles row, in
// the shape prod's Postgres logged it (2026-12-04; the id is made up).
const missingProfile = {
  code: "23503",
  message:
    'insert or update on table "page_views" violates foreign key constraint "page_views_user_id_fkey"',
  details:
    'Key (user_id)=(00000000-0000-4000-8000-00000000abcd) is not present in table "profiles".',
};

function recorder(...answers) {
  const rows = [];
  const run = async (row) => {
    rows.push(row);
    return answers[rows.length - 1];
  };
  return { rows, run };
}

const row = {
  visitor_id: "6b0f3f7e-0000-4000-8000-000000000001",
  user_id: "00000000-0000-4000-8000-00000000abcd",
  path: "/",
};

test("its own FK refusal: one retry with the user column null, the rest unchanged", async () => {
  const kept = { data: { id: 7 }, error: null };
  const { rows, run } = recorder({ data: null, error: missingProfile }, kept);
  const result = await withoutMissingProfile(
    run,
    row,
    "user_id",
    "page_views_user_id_fkey",
  );
  assert.equal(result, kept);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], row);
  assert.deepEqual(rows[1], { ...row, user_id: null });
});

test("success: one call, its answer returned as it came", async () => {
  const ok = { data: { id: 1 }, error: null };
  const { rows, run } = recorder(ok);
  assert.equal(
    await withoutMissingProfile(run, row, "user_id", "page_views_user_id_fkey"),
    ok,
  );
  assert.equal(rows.length, 1);
});

for (const [name, error] of [
  ["a unique violation", { code: "23505", message: "duplicate key value" }],
  ["a network error without a code", { message: "fetch failed" }],
  [
    "another foreign key",
    {
      code: "23503",
      message:
        'insert or update on table "job_applications" violates foreign key constraint "job_applications_service_id_fkey"',
    },
  ],
  ["a 23503 without a message", { code: "23503" }],
  [
    "a constraint whose name only contains the expected one",
    {
      code: "23503",
      message:
        'insert or update on table "x" violates foreign key constraint "page_views_user_id_fkey_old"',
    },
  ],
]) {
  test(`no retry on ${name}`, async () => {
    const answer = { data: null, error };
    const { rows, run } = recorder(answer);
    assert.equal(
      await withoutMissingProfile(
        run,
        row,
        "user_id",
        "page_views_user_id_fkey",
      ),
      answer,
    );
    assert.equal(rows.length, 1);
  });
}

test("no retry when the column is already null (a visitor)", async () => {
  const answer = { data: null, error: missingProfile };
  const { rows, run } = recorder(answer);
  const visitor = { ...row, user_id: null };
  assert.equal(
    await withoutMissingProfile(
      run,
      visitor,
      "user_id",
      "page_views_user_id_fkey",
    ),
    answer,
  );
  assert.equal(rows.length, 1);
});

test("a failing retry is returned, never a third try", async () => {
  const second = { data: null, error: { code: "57014", message: "timeout" } };
  const { rows, run } = recorder({ data: null, error: missingProfile }, second);
  assert.equal(
    await withoutMissingProfile(run, row, "user_id", "page_views_user_id_fkey"),
    second,
  );
  assert.equal(rows.length, 2);
});

test("the caller's row is not mutated", async () => {
  const { run } = recorder(
    { data: null, error: missingProfile },
    {
      data: null,
      error: null,
    },
  );
  const original = { ...row };
  await withoutMissingProfile(run, row, "user_id", "page_views_user_id_fkey");
  assert.deepEqual(row, original);
});
