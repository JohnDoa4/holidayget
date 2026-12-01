import eventManager from '../utils/eventManager.js';

const dropdowns = new Set();
let globalEventsRegistered = false;

const closeDropdown = (dropdown) => {
  const toggle = dropdown.querySelector('[data-language-toggle]');

  dropdown.classList.remove('is-open');
  toggle?.setAttribute('aria-expanded', 'false');
};

const openDropdown = (dropdown) => {
  const toggle = dropdown.querySelector('[data-language-toggle]');

  dropdowns.forEach((item) => {
    if (item !== dropdown) {
      closeDropdown(item);
    }
  });

  dropdown.classList.add('is-open');
  toggle?.setAttribute('aria-expanded', 'true');
};

const toggleDropdown = (dropdown) => {
  if (dropdown.classList.contains('is-open')) {
    closeDropdown(dropdown);
  } else {
    openDropdown(dropdown);
  }
};

const registerGlobalEvents = () => {
  if (globalEventsRegistered) {
    return;
  }

  eventManager.register('click', (e) => {
    dropdowns.forEach((dropdown) => {
      if (!dropdown.isConnected) {
        dropdowns.delete(dropdown);
        return;
      }

      if (!dropdown.contains(e.target)) {
        closeDropdown(dropdown);
      }
    });
  }, 'language-dropdown');

  eventManager.register('keydown', (e) => {
    if (e.key !== 'Escape') {
      return;
    }

    dropdowns.forEach((dropdown) => {
      if (!dropdown.isConnected) {
        dropdowns.delete(dropdown);
        return;
      }

      closeDropdown(dropdown);
    });
  }, 'language-dropdown');

  globalEventsRegistered = true;
};

export default (root = document) => {
  const items = root.querySelectorAll('[data-language-dropdown]');

  if (!items.length) {
    return;
  }

  items.forEach((dropdown) => {
    if (dropdown.dataset.languageDropdownInitialized === 'true') {
      return;
    }

    const toggle = dropdown.querySelector('[data-language-toggle]');
    const list = dropdown.querySelector('[data-language-list]');

    if (!toggle || !list) {
      return;
    }

    dropdown.dataset.languageDropdownInitialized = 'true';
    dropdowns.add(dropdown);

    toggle.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleDropdown(dropdown);
    });
  });

  registerGlobalEvents();
};
