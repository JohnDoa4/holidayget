import eventManager from '../utils/eventManager.js';

/*
  [data-fit] is an illustration drawn in fixed mockup px (for example the channel diagram).
  When its parent is narrower, it is zoomed out as a whole to the width of the parent:
  --fit-scale (0..1) on it, used by `zoom` in its styles. Text and lines get smaller together
  with the drawing, so its parts keep their places.
*/
export default (root = document) => {
  const items = [...root.querySelectorAll('[data-fit]')];

  if (!items.length) return;

  const innerWidth = (box) => {
    const style = getComputedStyle(box);

    return box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  };

  const update = () => {
    items.forEach((item) => {
      // the own width of the drawing, without the zoom of the previous measure
      item.style.removeProperty('--fit-scale');

      const own = item.offsetWidth;
      const room = innerWidth(item.parentElement);
      const scale = own > 0 ? Math.min(1, room / own) : 1;

      item.style.setProperty('--fit-scale', scale.toFixed(4));
    });
  };

  update();
  eventManager.register('resize', update, 'fit-width');

  // the parent can change its width without a resize of the window
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(update);

    items.forEach((item) => observer.observe(item.parentElement));
  }

  document.fonts?.ready.then(update);
};
