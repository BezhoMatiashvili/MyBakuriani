/**
 * An account that signed in but never finished /auth/register has no
 * profiles row, so every foreign key to profiles(id) refuses its id (23503)
 * and the row was lost. Where the user column is optional (nullable,
 * ON DELETE SET NULL), a refusal by THAT column's own constraint is retried
 * once with the column NULL: the row is kept as an anonymous one (C8).
 * Anything else comes back as it came. Import-free: scripts/unit loads it.
 */
export async function withoutMissingProfile<
  Row extends Record<string, unknown>,
  Result extends { error: unknown },
>(
  run: (row: Row) => PromiseLike<Result>,
  row: Row,
  column: keyof Row & string,
  constraint: string,
): Promise<Result> {
  const first = await run(row);
  const error = first.error as { code?: unknown; message?: unknown } | null;
  if (
    row[column] == null ||
    error?.code !== "23503" ||
    typeof error.message !== "string" ||
    !error.message.includes(`"${constraint}"`)
  ) {
    return first;
  }
  return run({ ...row, [column]: null });
}
