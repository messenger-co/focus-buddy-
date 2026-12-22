type Box = { left: number; top: number; right: number; bottom: number };

const meets = (a: Box, b: Box) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

const PRESSABLE = "a, button, input, select, summary, textarea";

/** True when a line of the page's own text, or something to press or write in, lies under this box (viewport pixels). */
export function textUnder(box: Box): boolean {
  const page = document.querySelector("main");
  if (!page) return false;
  for (const control of Array.from(page.querySelectorAll(PRESSABLE))) {
    const area = control.getBoundingClientRect();
    if (area.width && area.height && meets(area, box)) return true;
  }
  const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    const text = walker.currentNode;
    const host = text.parentElement;
    if (!host || !text.textContent?.trim()) continue;
    // The block is measured first: most of the page is nowhere near.
    const block = host.getBoundingClientRect();
    if (!block.width || !meets(block, box)) continue;
    range.selectNodeContents(text);
    for (const line of Array.from(range.getClientRects())) if (line.width && meets(line, box)) return true;
  }
  return false;
}
