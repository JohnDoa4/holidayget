import eventManager from '../utils/eventManager.js';
import readZoom from '../utils/readZoom.js';

// tilt of the top edge of the colour when it appears, deg, if data-stage-angle is not given
const DEFAULT_ANGLE = 5;
// the colour covers the photo this many times faster than the page scrolls
const SPEED = 2;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/*
  [data-stage-hold] is the top of the page; its [data-stage-pin] holds the breadcrumbs, the hero
  and the photo [data-stage-photo] with the phrase [data-stage-slogan]. [data-stage] is the block
  after it, with the heading [data-stage-title].
  With the script (.is-staged on both) the top of the page stays still (sticky) for as much scroll
  as the photo is high (--stage-hold), and the header stays shown (data-header-hold). Meanwhile the
  block scrolls up over the photo as usual, and the photo itself is covered with the colour from
  below, under the phrase (--stage-cover on the photo), SPEED times as fast as the scroll. When the
  photo is covered or the top of the block comes to the bottom of the phrase, the block gets
  .is-covered: its part over the photo becomes transparent (its
  colour moves --stage-overlap down), so the phrase shows under the heading. When the heading comes to the bottom of the
  phrase, the phrase fades out (--slogan-opacity); when the heading stands in its place, the stop
  ends and everything scrolls together. The top of the page stops where it stands at the top of the
  page (--stage-stick); in a low window the colour comes in from below its bottom edge.
  On the way the top edge of the colour turns from data-stage-angle degrees (5 by default, the left
  end higher) to level (--panel-angle), the colour goes from butter to sage (--stage-tint: the
  butter layer fades out) and the picture [data-zoom-target] grows by data-zoom (0.2 by default).
  Only shifts, turns and transparency change on scroll, so the browser does not redraw the layers.
  Without the script and with "reduce motion" nothing stops and the block simply follows the photo.
*/
export default (root = document) => {
  const hold = root.querySelector('[data-stage-hold]');
  const pin = hold?.querySelector('[data-stage-pin]');
  const photo = pin?.querySelector('[data-stage-photo]');
  const band = root.querySelector('[data-stage]');

  if (!pin || !photo || !band) return;

  const slogan = photo.querySelector('[data-stage-slogan]');
  const title = band.querySelector('[data-stage-title]');
  const picture = photo.querySelector('[data-zoom-target]');
  const zoom = readZoom(photo.dataset.zoom);
  const givenAngle = band.dataset.stageAngle?.trim() ? Number(band.dataset.stageAngle) : DEFAULT_ANGLE;
  const angle = Number.isFinite(givenAngle) ? clamp(givenAngle, 0, 45) : DEFAULT_ANGLE;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // scroll where the stop starts and how long it lasts; null while there is no effect
  let layout = null;
  let pending = 0;

  const unstage = () => {
    layout = null;
    [hold, band].forEach((element) => {
      element.classList.remove('is-staged', 'is-covered');
      element.style.removeProperty('--stage-hold');
    });
    hold.style.removeProperty('--stage-stick');
    delete hold.dataset.headerHold;
    ['--stage-overlap', '--stage-tint'].forEach((name) => band.style.removeProperty(name));
    ['--stage-cover', '--stage-tint', '--panel-angle'].forEach((name) => photo.style.removeProperty(name));
    slogan?.style.removeProperty('--slogan-opacity');
    picture?.style.removeProperty('--zoom-scale');
  };

  const render = () => {
    pending = 0;

    if (!layout) return;

    const { start, length } = layout;
    const scrolled = clamp(window.scrollY - start, 0, length);
    const covered = Math.min(length, SPEED * scrolled);
    // the block itself already lies this far over the photo
    const overlap = clamp(photo.getBoundingClientRect().bottom - band.getBoundingClientRect().top, 0, length);
    const progress = length > 0 ? covered / length : 1;

    band.classList.toggle('is-covered', covered >= length || overlap >= layout.under);
    band.style.setProperty('--stage-overlap', `${overlap.toFixed(1)}px`);
    band.style.setProperty('--stage-tint', (1 - progress).toFixed(3));
    photo.style.setProperty('--stage-cover', `${covered.toFixed(1)}px`);
    photo.style.setProperty('--stage-tint', (1 - progress).toFixed(3));
    photo.style.setProperty('--panel-angle', `${(angle * (1 - progress)).toFixed(3)}deg`);
    picture?.style.setProperty('--zoom-scale', (1 + zoom * progress).toFixed(4));

    if (!slogan || !title) return;

    // 1 while the heading is below the phrase, 0 when it stands at the top of the phrase
    const phrase = slogan.getBoundingClientRect();
    const fade = (title.getBoundingClientRect().top - phrase.top) / Math.max(1, phrase.height);

    slogan.style.setProperty('--slogan-opacity', clamp(fade, 0, 1).toFixed(3));
  };

  const schedule = () => {
    if (!pending) pending = window.requestAnimationFrame(render);
  };

  const measure = () => {
    if (reducedMotion.matches) {
      unstage();
      return;
    }

    const length = photo.offsetHeight;
    const top = hold.getBoundingClientRect().top + window.scrollY;
    const stick = top;
    const start = 0;

    [hold, band].forEach((element) => {
      element.classList.add('is-staged');
      element.style.setProperty('--stage-hold', `${length}px`);
    });
    hold.style.setProperty('--stage-stick', `${stick}px`);
    // the header stays shown until the stop ends
    hold.dataset.headerHold = Math.round(start + length);
    // how far the block goes over the photo before its top comes to the bottom of the phrase
    const phrase = slogan ? slogan.getBoundingClientRect().bottom - photo.getBoundingClientRect().top : 0;

    layout = { start, length, under: Math.max(0, length - phrase) };
    render();
  };

  measure();
  eventManager.register('scroll', schedule, 'stage-scroll');
  eventManager.register('resize', measure, 'stage-scroll');
  reducedMotion.addEventListener('change', measure);
  document.fonts?.ready.then(measure);
};
