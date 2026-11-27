// The admin review backlog rule (C26): one meaning of "waiting over 24 hours"
// for the home banner and the verifications chip. No imports: client
// components and scripts/unit load it.

export const BACKLOG_MS = 24 * 60 * 60 * 1000;

/** Waiting strictly longer than 24 hours at `now`. */
export function isOverBacklog(
  createdAt: string | null | undefined,
  now: number,
): boolean {
  return Boolean(createdAt) && now - Date.parse(createdAt as string) > BACKLOG_MS;
}

/** The instant an item must be older than to be over the backlog at `now`. */
export function overdueCutoff(now: number): string {
  return new Date(now - BACKLOG_MS).toISOString();
}
