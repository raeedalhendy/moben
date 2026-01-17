import raw from "../data/quran_pages";
import { ensureArray } from "../utils/arrays";

// نحول أي شكل إلى Array صفحات
const pagesArr = ensureArray(raw);

// نتأكد أن كل عنصر فيه رقم صفحة
const normalized = pagesArr
  .map((p) => {
    const page = Number(p?.page ?? p?.page_number ?? p?.id);
    const items = ensureArray(p?.items ?? p?.ayahs ?? p?.verses);
    return Number.isFinite(page) ? { page, items } : null;
  })
  .filter(Boolean)
  .sort((a, b) => a.page - b.page);

const pageMap = new Map();
for (const p of normalized) pageMap.set(p.page, p);

export function getMinPage() {
  return normalized.length ? normalized[0].page : 1;
}

export function getMaxPage() {
  return normalized.length ? normalized[normalized.length - 1].page : 1;
}

export function getPageData(pageNumber) {
  return pageMap.get(pageNumber) || { page: pageNumber, items: [] };
}
