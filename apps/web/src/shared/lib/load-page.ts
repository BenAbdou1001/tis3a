/**
 * For a route loader: waits for every query of the page, so its skeleton stays until the whole page can show. A failed
 * one does not stop the others: the page reads the same query and shows its error.
 */
export async function loadPage(...queries: Promise<unknown>[]): Promise<void> {
  await Promise.allSettled(queries)
}
