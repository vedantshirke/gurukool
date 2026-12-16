/** Supabase / PostgREST result helpers (kept apart from client.ts so tests needn't load expo-sqlite). */
type Res = { data: unknown; error: { message: string } | null };

/** The data of a Supabase / PostgREST result, or throws with what failed. */
export function check<R extends Res>(res: R, what: string): R['data'] {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data;
}

/** A list result (`[]` when PostgREST returns null). */
export const rows = <T>(res: { data: T[] | null; error: { message: string } | null }, what: string): T[] => check(res, what) ?? [];

/** A single row that must be there (`.single()` results). */
export function one<T>(res: { data: T | null; error: { message: string } | null }, what: string): T {
  const d = check(res, what);
  if (d === null || d === undefined) throw new Error(`${what}: no row`);
  return d;
}
