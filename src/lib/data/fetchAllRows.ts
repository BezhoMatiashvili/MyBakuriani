// Reads every row of a listing query (C63). A fixed .limit() hides the rows past
// it without an error, and the API itself cuts one answer at its max rows (1000
// by default), so a list is read in batches until one comes back empty.
//
// The query must end its sort on a unique key (.order("id")), so batches neither
// skip nor repeat a row, apply .range(from, to), and ask for no count: with one,
// the batch past the last row answers 416 instead of nothing.

const BATCH_SIZE = 1000;

export async function fetchAllRows<T>(
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    // The next batch starts after what arrived, so a lower max-rows only means
    // more batches, never a gap.
    const { data, error } = await page(
      rows.length,
      rows.length + BATCH_SIZE - 1,
    );
    if (error) throw error;
    if (!data?.length) return rows;
    rows.push(...data);
  }
}
