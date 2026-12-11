const DURATION = 600;
// pause between automatic turns when data-carousel-autoplay has no value, ms
const AUTOPLAY_DELAY = 3000;
// the carousel turns by itself while at least this share of the cards is on the screen
const VISIBLE_SHARE = 0.3;
const DRAG_THRESHOLD = 6;
// distance between the centres of two neighbouring cards, in card widths
const CARD_SPACING = 1.15;

const easeOut = (progress) => 1 - (1 - progress) ** 3;
const modulo = (value, count) => ((value % count) + count) % count;

/*
  Endless carousel. `position` is a continuous number of the card in focus; every card gets
  `--offset`, its distance from that position, kept between -count/2 and count/2.
  The jump from one end to the other happens outside the screen.

  With data-carousel-autoplay="3000" it turns to the next card by itself after that many ms; any
  choice made by the visitor starts the count again. It waits while the pointer is over the card
  in focus or over [data-carousel-hold], while a card is dragged, while it has keyboard focus,
  while it is off the screen or the page is hidden. With "reduce motion" it does not turn.
*/
const initCarousel = (carousel) => {
  const stage = carousel.querySelector('[data-carousel-stage]');
  const slides = [...carousel.querySelectorAll('[data-carousel-slide]')];

  if (!stage || slides.length < 2) return;

  const captions = [...carousel.querySelectorAll('[data-carousel-caption]')];
  const tabs = [...carousel.querySelectorAll('[data-carousel-tab]')];
  // the row of tabs scrolls on narrow screens
  const tabList = carousel.querySelector('[data-carousel-tabs]');
  const count = slides.length;
  const half = count / 2;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // on touch screens :hover stays after a tap, so it only counts with a pointer
  const pointer = window.matchMedia('(hover: hover)');
  const holders = [...carousel.querySelectorAll('[data-carousel-hold]')];
  const live = captions[0]?.parentElement;
  const autoplay = carousel.dataset.carouselAutoplay !== undefined;
  const delay = Number(carousel.dataset.carouselAutoplay) || AUTOPLAY_DELAY;

  let timer = 0;
  let visible = !('IntersectionObserver' in window);
  let position = Math.max(0, slides.findIndex((slide) => slide.classList.contains('is-active')));
  let target = position;
  let frame = 0;
  let drag = null;
  let ignoreClick = false;

  const offsetOf = (index) => modulo(index - position + half, count) - half;

  const render = () => {
    slides.forEach((slide, index) => {
      const offset = offsetOf(index);

      slide.style.setProperty('--offset', offset.toFixed(4));
      slide.style.zIndex = String(count - Math.round(Math.abs(offset)));
    });
  };

  // brings the chosen tab to the middle of the row; the page itself does not move
  const centreTab = (tab) => {
    if (!tabList || tabList.scrollWidth <= tabList.clientWidth) return;

    tabList.scrollTo({
      left: tab.offsetLeft - (tabList.clientWidth - tab.offsetWidth) / 2,
      behavior: reducedMotion.matches ? 'auto' : 'smooth',
    });
  };

  const setActive = (index) => {
    slides.forEach((slide, i) => {
      slide.classList.toggle('is-active', i === index);
      slide.setAttribute('aria-hidden', String(i !== index));
    });
    captions.forEach((caption, i) => caption.classList.toggle('is-active', i === index));
    tabs.forEach((tab, i) => {
      tab.classList.toggle('is-active', i === index);

      if (i === index) {
        tab.setAttribute('aria-current', 'true');
        centreTab(tab);
      } else {
        tab.removeAttribute('aria-current');
      }
    });
  };

  const stop = () => {
    window.cancelAnimationFrame(frame);
    frame = 0;
  };

  const isHeld = () => Boolean(drag)
    || !visible
    || document.hidden
    || Boolean(carousel.querySelector(':focus-visible'))
    || (pointer.matches
      && [slides[modulo(target, count)], ...holders].some((element) => element.matches(':hover')));

  // starts the count to the next automatic turn
  const wait = () => {
    window.clearTimeout(timer);

    if (!autoplay || reducedMotion.matches) return;

    timer = window.setTimeout(() => {
      if (isHeld()) {
        wait();
        return;
      }

      animateTo(target + 1, { automatic: true });
    }, delay);
  };

  const animateTo = (next, { automatic = false } = {}) => {
    stop();
    wait();
    // screen readers hear the new text only when the visitor has chosen the card
    live?.setAttribute('aria-live', automatic ? 'off' : 'polite');
    target = next;
    setActive(modulo(target, count));

    const from = position;
    const startedAt = performance.now();

    if (reducedMotion.matches || from === target) {
      position = target;
      render();
      return;
    }

    const step = (now) => {
      const progress = Math.min(1, Math.max(0, (now - startedAt) / DURATION));

      position = from + (target - from) * easeOut(progress);
      render();
      frame = progress < 1 ? window.requestAnimationFrame(step) : 0;
    };

    frame = window.requestAnimationFrame(step);
  };

  // the shortest way round to the chosen card
  const goTo = (index) => {
    const current = modulo(target, count);
    const delta = modulo(index - current + half, count) - half;

    animateTo(target + delta);
  };

  carousel.querySelector('[data-carousel-prev]')?.addEventListener('click', () => animateTo(target - 1));
  carousel.querySelector('[data-carousel-next]')?.addEventListener('click', () => animateTo(target + 1));
  tabs.forEach((tab, index) => tab.addEventListener('click', () => goTo(index)));
  slides.forEach((slide, index) => slide.addEventListener('click', () => {
    if (!ignoreClick) goTo(index);
  }));

  carousel.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

    event.preventDefault();
    animateTo(target + (event.key === 'ArrowRight' ? 1 : -1));

    if (tabs.includes(document.activeElement)) {
      tabs[modulo(target, count)].focus();
    }
  });

  stage.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;

    stop();
    ignoreClick = false;
    drag = {
      id: event.pointerId,
      startX: event.clientX,
      from: position,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
      moved: false,
    };
  });

  stage.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;

    const distance = event.clientX - drag.startX;

    if (!drag.moved) {
      if (Math.abs(distance) < DRAG_THRESHOLD) return;

      drag.moved = true;
      stage.setPointerCapture(event.pointerId);
      stage.classList.add('is-dragging');
    }

    const spacing = slides[0].offsetWidth * CARD_SPACING;
    const elapsed = event.timeStamp - drag.lastTime;

    if (elapsed > 0) {
      // cards per millisecond
      drag.velocity = -(event.clientX - drag.lastX) / spacing / elapsed;
      drag.lastX = event.clientX;
      drag.lastTime = event.timeStamp;
    }

    position = drag.from - distance / spacing;
    render();
  });

  const release = (event) => {
    if (!drag || event.pointerId !== drag.id) return;

    const { moved, velocity, lastTime } = drag;
    // a quick flick carries the carousel one card further
    const momentum = event.timeStamp - lastTime < 100 ? Math.max(-1, Math.min(1, velocity * 200)) : 0;

    drag = null;
    ignoreClick = moved;
    stage.classList.remove('is-dragging');
    animateTo(Math.round(position + (moved ? momentum : 0)));
  };

  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);

  setActive(position);
  render();

  if (!autoplay) return;

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      const seen = entry.intersectionRatio >= VISIBLE_SHARE;

      // the full pause passes after the carousel comes into view
      if (seen && !visible) wait();

      visible = seen;
    }, { threshold: [0, VISIBLE_SHARE] }).observe(stage);
  }

  reducedMotion.addEventListener('change', wait);
  wait();
};

export default (root = document) => {
  root.querySelectorAll('[data-carousel]').forEach(initCarousel);
};
