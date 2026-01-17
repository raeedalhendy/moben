import { ensureArray } from "../utils/arrays";

export function normalizeRows(res) {
  // Array مباشرة
  if (Array.isArray(res)) return res;

  // { rows: [...] }
  if (Array.isArray(res?.rows)) return res.rows;

  // { rows: { _array: [...] } }
  if (Array.isArray(res?.rows?._array)) return res.rows._array;

  // fallback قوي
  return ensureArray(res);
}
