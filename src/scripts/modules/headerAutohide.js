import eventManager from '../utils/eventManager.js';

// smaller scroll steps are ignored, so the header does not flicker
const THRESHOLD = 6;

/*
  [data-header-autohide] gets .is-hidden while the page is scrolled down and loses it as soon as
  the page goes back up. At the top of the page, within its own height, it is always shown.
  While a [data-header-hold] block keeps the first screen still, the top of the page lasts until
  that scroll position.
*/
export default (root = document) => {
  const header = root.querySelector('[data-header-autohide]');

  if (!header) return;

  const position = () => Math.max(0, window.scrollY);
  let last = position();

  const update = () => {
    const current = position();

    const hold = Number(root.querySelector('[data-header-hold]')?.dataset.headerHold) || 0;

    if (current <= hold + header.offsetHeight) {
      header.classList.remove('is-hidden');
      last = current;
      return;
    }

    if (Math.abs(current - last) < THRESHOLD) return;

    header.classList.toggle('is-hidden', current > last);
    last = current;
  };

  eventManager.register('scroll', update, 'header-autohide');
};
