import burger from './modules/burger.js';
import elementorDefaultSpacing from './modules/elementorDefaultSpacing.js';
import languageDropdown from './modules/languageDropdown.js';

window.addEventListener('elementor/frontend/init', () => {
  if (!window.elementorFrontend) {
    return;
  }

  window.elementorFrontend.hooks.addAction('frontend/element_ready/global', ($scope) => {
    elementorDefaultSpacing($scope);
    burger($scope[0]);
    languageDropdown($scope[0]);
  });
});
