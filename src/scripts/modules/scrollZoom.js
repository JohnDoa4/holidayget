import eventManager from '../utils/eventManager.js';
import readZoom from '../utils/readZoom.js';

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/*
  [data-scroll-zoom] is a block whose [data-zoom-target] grows while the block crosses the screen:
  from its own size, when the block appears at the bottom, to 1 + data-zoom, when it leaves at the top.
*/
export default (root = document) => {
  const items = [...root.querySelectorAll('[data-scroll-zoom]')]
    .map((block) => ({
      block,
      target: block.querySelector('[data-zoom-target]'),
      zoom: readZoom(block.dataset.zoom),
    }))
    .filter((item) => item.target);

  if (!items.length) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;

  const render = () => {
    frame = 0;

    items.forEach(({ block, target, zoom }) => {
      if (reducedMotion.matches) {
        target.style.removeProperty('--zoom-scale');
        return;
      }

      const rect = block.getBoundingClientRect();
      const progress = clamp((window.innerHeight - rect.top) / (window.innerHeight + rect.height), 0, 1);

      target.style.setProperty('--zoom-scale', (1 + zoom * progress).toFixed(4));
    });
  };

  const schedule = () => {
    if (!frame) frame = window.requestAnimationFrame(render);
  };

  eventManager.register('scroll', schedule, 'scroll-zoom');
  eventManager.register('resize', schedule, 'scroll-zoom');
  reducedMotion.addEventListener('change', schedule);
  render();
};
