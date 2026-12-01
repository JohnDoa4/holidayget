const MIN_VISIBLE_TIME = 350;
const MAX_WAIT_TIME = 6000;

const setLoaderProgress = (loader, progress) => {
  loader.style.setProperty('--page-loader-progress', `${progress}%`);
};

const hideLoader = (loader, startedAt) => {
  const elapsed = performance.now() - startedAt;
  const delay = Math.max(0, MIN_VISIBLE_TIME - elapsed);

  window.setTimeout(() => {
    setLoaderProgress(loader, 100);
    loader.classList.add('is-complete');
    loader.classList.add('is-loaded');

    loader.addEventListener('transitionend', () => {
      loader.hidden = true;
    }, { once: true });
  }, delay);
};

export default function pageLoader() {
  const loader = document.querySelector('[data-page-loader]');

  if (!loader) {
    return;
  }

  const startedAt = performance.now();
  let isComplete = false;

  const complete = () => {
    if (isComplete) {
      return;
    }

    isComplete = true;
    hideLoader(loader, startedAt);
  };

  if (document.readyState === 'complete') {
    complete();
    return;
  }

  window.addEventListener('load', complete, { once: true });
  window.setTimeout(complete, MAX_WAIT_TIME);
}
