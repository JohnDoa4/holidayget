import eventManager from '../utils/eventManager.js';

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/*
  [data-parallax="0.2"] moves by a share of the scroll of its area ([data-parallax-area] or
  the parent). The shift is zero when the area is in the middle of the screen and goes both
  ways. It is limited by how much the element is taller than the area.
*/
export default (root = document) => {
  const elements = [...root.querySelectorAll('[data-parallax]')];

  if (!elements.length) return;

  const items = elements.map((element) => ({
    element,
    area: element.closest('[data-parallax-area]') || element.parentElement,
    speed: Number(element.dataset.parallax) || 0,
  }));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;

  const render = () => {
    frame = 0;

    items.forEach(({ element, area, speed }) => {
      if (reducedMotion.matches) {
        element.style.removeProperty('--parallax-shift');
        return;
      }

      const rect = area.getBoundingClientRect();
      const distance = window.innerHeight / 2 - (rect.top + rect.height / 2);
      const max = Math.max(0, (element.offsetHeight - area.offsetHeight) / 2);

      element.style.setProperty('--parallax-shift', `${clamp(distance * speed, -max, max).toFixed(1)}px`);
    });
  };

  const schedule = () => {
    if (!frame) frame = window.requestAnimationFrame(render);
  };

  eventManager.register('scroll', schedule, 'parallax');
  eventManager.register('resize', schedule, 'parallax');
  reducedMotion.addEventListener('change', schedule);
  render();
};
