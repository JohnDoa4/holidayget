// a CSS time in milliseconds; the build may rewrite "450ms" as ".45s"
const toMilliseconds = (time) => (parseFloat(time) || 0) * (time.trim().endsWith('ms') ? 1 : 1000);

/*
  A <details data-accordion> that opens and closes smoothly: the height and the opacity of
  [data-accordion-panel] are animated. Duration and easing come from --duration-reveal and --ease-out.
  Without the script, or with "reduce motion", the browser opens and closes it at once.
*/
const initAccordion = (item, reducedMotion) => {
  const trigger = item.querySelector('[data-accordion-trigger]');
  const panel = item.querySelector('[data-accordion-panel]');

  if (!trigger || !panel || !panel.animate) return;

  let animation = null;

  const finish = (opening) => {
    // close first: cancelling the animation before that would show the full answer for a moment
    if (!opening) item.open = false;

    item.classList.remove('is-closing');
    animation?.cancel();
    animation = null;
  };

  trigger.addEventListener('click', (event) => {
    if (reducedMotion.matches) return;

    event.preventDefault();

    const opening = !item.open || item.classList.contains('is-closing');
    // where the panel is now, also in the middle of the previous movement
    const fromHeight = item.open ? panel.offsetHeight : 0;
    const fromOpacity = item.open ? Number(getComputedStyle(panel).opacity) : 0;

    animation?.cancel();
    item.classList.toggle('is-closing', !opening);

    if (opening) item.open = true;

    const style = getComputedStyle(document.documentElement);

    animation = panel.animate(
      [
        { height: `${fromHeight}px`, opacity: fromOpacity },
        { height: `${opening ? panel.scrollHeight : 0}px`, opacity: opening ? 1 : 0 },
      ],
      {
        duration: toMilliseconds(style.getPropertyValue('--duration-reveal')),
        easing: style.getPropertyValue('--ease-out').trim() || 'ease-out',
        fill: 'forwards',
      },
    );
    animation.onfinish = () => finish(opening);
  });
};

export default (root = document) => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  root.querySelectorAll('[data-accordion]').forEach((item) => initAccordion(item, reducedMotion));
};
