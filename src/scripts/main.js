import accordion from './modules/accordion.js';
import burger from './modules/burger.js';
import carousel from './modules/carousel.js';
import diagram from './modules/diagram.js';
import fitWidth from './modules/fitWidth.js';
import headerAutohide from './modules/headerAutohide.js';
import pageLoader from './modules/pageLoader.js';
import parallax from './modules/parallax.js';
import popup from './modules/popup.js';
import reveal from './modules/reveal.js';
import scrollTo from './modules/scrollTo.js';
import scrollZoom from './modules/scrollZoom.js';
import stageScroll from './modules/stageScroll.js';
import videoRenderer from './modules/videoRenderer.js';
import wpcf7FileInput from './modules/wpcf7FileInput.js';

const modules = [
  reveal,
  burger,
  pageLoader,
  popup,
  scrollTo,
  videoRenderer,
  wpcf7FileInput,
  carousel,
  diagram,
  fitWidth,
  parallax,
  accordion,
  stageScroll,
  headerAutohide,
  scrollZoom,
];

document.documentElement.classList.add('has-js');

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}

function init() {
  // an error in one module does not stop the others
  modules.forEach((module) => {
    try {
      module();
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error(error);
    }
  });
}
