import eventManager from '../utils/eventManager.js';
import readZoom from '../utils/readZoom.js';

// root font size of the mockup: the page scales with the window by changing the root size
const DESIGN_ROOT = 16;
// free space above the phrase on the photo, mockup px; smaller on low screens
const SLOGAN_SPACE = 80;
// the phrase starts to fade when the heading is this close to it, mockup px
const FADE_GAP = 24;
// and is gone when the heading has covered it down to this share of its height
const FADE_END = 0.25;
// tilt of the top edge of the panel when it appears, deg, if data-intro-angle is not given
const DEFAULT_ANGLE = 5;
// the colour of the panel is solid when its edge has passed this share of its way up the photo
const FILL_END = 0.5;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

// position of the element inside its container as laid out, without any movement
const topInside = (element, container) => {
  let top = 0;

  for (let node = element; node && node !== container; node = node.offsetParent) {
    top += node.offsetTop;
  }

  return top;
};

/*
  [data-intro] stays still while [data-intro-panel], the block after it, rises over
  [data-intro-photo]. The phrase [data-intro-slogan] on the photo fades out when
  [data-intro-title] of the panel reaches it. When the heading has taken the place of the
  phrase, the page scrolls as usual. data-header-hold tells the header how long to stay.
  While the panel covers the photo, its [data-zoom-target] grows to 1 + data-zoom of the
  photo (0.2 by default) and the top edge of the panel turns from data-intro-angle degrees
  (5 by default, 0 keeps it level; the left end is the higher one) to level, which it reaches
  at the top of the photo. --panel-progress goes from 0 to 1 over the whole way of the panel:
  its colour changes with it. --panel-fill goes from 0 to 1 while the edge covers the lower
  half of the part of the photo that is on the screen: the colour appears from transparent.
  Without this (no script, "reduce motion", a window too low for the phrase) the blocks
  simply follow one another.
*/
export default (root = document) => {
  const intro = root.querySelector('[data-intro]');
  const top = intro?.querySelector('[data-intro-top]');
  const photo = intro?.querySelector('[data-intro-photo]');
  const slogan = intro?.querySelector('[data-intro-slogan]');
  const panel = root.querySelector('[data-intro-panel]');
  const title = panel?.querySelector('[data-intro-title]');

  if (!top || !photo || !slogan || !title) return;

  const picture = photo.querySelector('[data-zoom-target]');
  const zoom = readZoom(photo.dataset.zoom);
  const givenAngle = panel.dataset.introAngle?.trim() ? Number(panel.dataset.introAngle) : DEFAULT_ANGLE;
  const angle = Number.isFinite(givenAngle) ? clamp(givenAngle, 0, 45) : DEFAULT_ANGLE;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // distances from the top of the photo, null while the blocks are not pinned
  let layout = null;
  let frame = 0;

  const setPinned = (pinned) => {
    intro.classList.toggle('is-pinned', pinned);
    panel.classList.toggle('is-pinned', pinned);

    if (pinned) return;

    layout = null;
    delete intro.dataset.headerHold;
    slogan.style.removeProperty('--slogan-opacity');
    picture?.style.removeProperty('--zoom-scale');
    ['--intro-travel', '--panel-progress', '--panel-slope', '--panel-fill']
      .forEach((name) => panel.style.removeProperty(name));
    ['--intro-top', '--intro-slogan-top', '--intro-travel']
      .forEach((name) => intro.style.removeProperty(name));
  };

  const render = () => {
    frame = 0;

    if (!layout) return;

    const { titleTop, sloganTop, sloganHeight, gap, travel, width, hidden, visible } = layout;
    const photoRect = photo.getBoundingClientRect();
    const panelTop = panel.getBoundingClientRect().top;
    // how far the panel has risen from the bottom of the photo
    const risen = photoRect.bottom - panelTop;
    const covered = clamp(risen / photoRect.height, 0, 1);

    // counted from the moment the edge comes onto the screen
    const fill = clamp((risen - hidden) / (visible * FILL_END), 0, 1);

    panel.style.setProperty('--panel-fill', fill.toFixed(3));
    picture?.style.setProperty('--zoom-scale', (1 + zoom * covered).toFixed(4));
    panel.style.setProperty('--panel-progress', clamp(risen / travel, 0, 1).toFixed(3));

    // how much lower the right end of the edge is with the angle left at this moment
    const slope = Math.tan((angle * (1 - covered) * Math.PI) / 180) * width;

    panel.style.setProperty('--panel-slope', `${slope.toFixed(1)}px`);

    // how far the heading is below the top of the photo
    const distance = panelTop + titleTop - photoRect.top;
    const gone = sloganTop + sloganHeight * FADE_END;
    const whole = sloganTop + sloganHeight + gap;
    const opacity = clamp((distance - gone) / (whole - gone), 0, 1);

    slogan.style.setProperty('--slogan-opacity', opacity.toFixed(3));
  };

  const schedule = () => {
    if (!frame) frame = window.requestAnimationFrame(render);
  };

  const measure = () => {
    if (reducedMotion.matches) {
      setPinned(false);
      return;
    }

    intro.style.setProperty('--intro-top', `${top.offsetHeight}px`);
    setPinned(true);

    const photoHeight = photo.offsetHeight;
    const sloganHeight = slogan.offsetHeight;
    const stickyTop = parseFloat(getComputedStyle(top).top);
    // the part of the photo that is on the screen at the start; on phones the photo is taller
    const visibleHeight = Math.min(photoHeight, window.innerHeight - stickyTop - top.offsetHeight);

    if (visibleHeight < sloganHeight) {
      setPinned(false);
      return;
    }

    const scale = parseFloat(getComputedStyle(document.documentElement).fontSize) / DESIGN_ROOT;
    const sloganTop = Math.min(SLOGAN_SPACE * scale, (visibleHeight - sloganHeight) / 2);
    const titleTop = topInside(title, panel);
    // the panel crosses the photo and goes on until its heading takes the place of the phrase
    const travel = Math.max(0, Math.round(photoHeight + titleTop - sloganTop));

    // the layer with the phrase starts under the header, the photo lower by the heading
    intro.style.setProperty('--intro-slogan-top', `${top.offsetHeight + sloganTop}px`);
    intro.style.setProperty('--intro-travel', `${travel}px`);
    panel.style.setProperty('--intro-travel', `${travel}px`);

    // the scroll position at which the first screen starts to move
    const pinnedAt = intro.getBoundingClientRect().top + window.scrollY - stickyTop;

    intro.dataset.headerHold = Math.round(pinnedAt + travel);
    layout = {
      titleTop,
      sloganTop,
      sloganHeight,
      travel,
      gap: FADE_GAP * scale,
      width: panel.offsetWidth,
      visible: visibleHeight,
      // the part of the photo below the screen at the start
      hidden: photoHeight - visibleHeight,
    };
    render();
  };

  measure();
  eventManager.register('scroll', schedule, 'intro-scroll');
  eventManager.register('resize', measure, 'intro-scroll');
  reducedMotion.addEventListener('change', measure);

  // the heading settles after loading, the phrase changes when the fonts arrive
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(measure);

    observer.observe(top);
    observer.observe(slogan);
  }

  document.fonts?.ready.then(measure);
};
