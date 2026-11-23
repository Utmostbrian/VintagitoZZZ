export const PAGE_GAP = '…';

/** Páginas visibles del pie, como en el wireframe «‹ Anterior 1 2 3 … 9»: las tres primeras, la actual y la última. */
export function visiblePages(current, count) {
  const pages = [...new Set([1, 2, 3, current, count])].filter((page) => page <= count).sort((a, b) => a - b);
  return pages.flatMap((page, index) => (index > 0 && page - pages[index - 1] > 1 ? [PAGE_GAP, page] : [page]));
}
