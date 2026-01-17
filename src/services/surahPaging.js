export function buildSurahPages(verses, versesPerPage = 8) {
  const arr = Array.isArray(verses) ? verses : [];
  const vpp = Number(versesPerPage) || 8;

  const pages = [];
  for (let i = 0; i < arr.length; i += vpp) {
    pages.push(arr.slice(i, i + vpp));
  }
  return pages;
}
