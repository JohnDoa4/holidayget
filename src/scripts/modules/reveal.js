// how much of the page, in screen heights, appears right after loading
const INITIAL_SCREENS = 2;
// pause between neighbours that appear together, in ms
const STEP = 90;
// the longest wait: at loading, and shorter while scrolling so the page does not stay empty
const MAX_LOAD_DELAY = 900;
const MAX_SCROLL_DELAY = 360;

const show = (elements, maxDelay) => {
  elements.forEach((element, index) => {
    element.style.setProperty('--reveal-delay', `${Math.min(index * STEP, maxDelay)}ms`);
    element.classList.add('is-revealed');
  });
};

/*
  [data-reveal] appears with an animation (styles: components/reveal.scss). The first screens appear
  one after another when the page loads, the rest when they are scrolled to.
*/
export default (root = document) => {
  const elements = [...root.querySelectorAll('[data-reveal]')];

  // tells the script in the page head that the content will be shown
  document.documentElement.classList.add('reveal-started');

  if (!elements.length) return;

  if (!('IntersectionObserver' in window)) {
    show(elements, MAX_LOAD_DELAY);
    return;
  }

  const limit = window.innerHeight * INITIAL_SCREENS;
  const first = elements.filter((element) => element.getBoundingClientRect().top < limit);
  const observer = new IntersectionObserver((entries) => {
    // what was jumped over waits and appears when the page comes back to it
    const reached = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target);

    reached.forEach((element) => observer.unobserve(element));
    show(reached, MAX_SCROLL_DELAY);
  }, { rootMargin: '0px 0px -40px 0px' });

  show(first, MAX_LOAD_DELAY);
  elements
    .filter((element) => !first.includes(element))
    .forEach((element) => observer.observe(element));
};
