/** Host scheduling only: a changed local transport file merits *requalification*, not trust. */
export function blockedCarrierHasNewSource(
  previous: { phase?: string; mtimeMs?: number; bytes?: number } | null | undefined,
  observed: { mtimeMs: number; bytes: number } | null | undefined
): boolean {
  return Boolean(previous?.phase === 'blocked' && observed &&
    (previous.bytes !== observed.bytes || previous.mtimeMs !== observed.mtimeMs));
}

/** Only initial file-arrival/read failures get a short grace period. A
 * semantic rejection, unsafe archive or failed integrity check is not retried. */
export function isIncomingArrivalError(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code || '';
  const message = error instanceof Error ? error.message : String(error);
  return ['ENOENT', 'EBUSY', 'EACCES', 'EPERM'].includes(code) ||
    /tiinex\.(?:zip\.(?:too-small|eocd-missing|source-changed|source-truncated|central-directory-invalid|bounds-invalid)|discovery\.source-changed)(?:[:\s]|$)/.test(message);
}

/** Try immediately on ordinary input. Retry a transient read failure only
 * while this exact loading card remains active, with no change to qualification. */
export async function qualifyIncomingWithGrace<T>(
  qualify: () => Promise<T>, waitForArrival: () => Promise<void>, current: () => boolean
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try { return await qualify(); }
    catch (error) {
      if (attempt >= 2 || !current() || !isIncomingArrivalError(error)) throw error;
      await waitForArrival();
      if (!current()) throw error;
    }
  }
}
