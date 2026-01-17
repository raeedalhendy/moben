export function ensureArray(x) {
  if (Array.isArray(x)) return x;
  if (!x) return [];

  // لو كانت Object فيها مصفوفة بالداخل
  if (Array.isArray(x.pages)) return x.pages;
  if (Array.isArray(x.data)) return x.data;
  if (Array.isArray(x.items)) return x.items;

  // لو كانت Object (قاموس) نحوله لقيم
  if (typeof x === "object") return Object.values(x);

  return [];
}
