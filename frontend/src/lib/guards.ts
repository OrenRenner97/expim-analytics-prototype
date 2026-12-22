/** Type guards for narrowing `unknown` values (JSON bodies, error details) without casts. */

/** True for non-null objects (including arrays). */
export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

/** Reads a string property from an unknown value, or undefined. */
export function readString(v: unknown, key: string): string | undefined {
  if (!isRecord(v)) return undefined;
  const x = v[key];
  return typeof x === 'string' ? x : undefined;
}
