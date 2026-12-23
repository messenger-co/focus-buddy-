/**
 * Looks at where things are, at most once a frame and right after that frame was drawn.
 *
 * Asking for a place while styles are waiting to be worked out makes the browser do all of that
 * at once, in the middle of a scroll. After the frame everything is settled, so the answer is free.
 */
export function afterFrame(look: () => void) {
  let frame = 0;
  let timer = 0;
  const ask = () => {
    if (frame || timer) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      timer = window.setTimeout(() => {
        timer = 0;
        look();
      });
    });
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    frame = timer = 0;
  };
  return { ask, stop };
}
