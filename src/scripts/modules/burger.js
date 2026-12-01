import eventManager from '../utils/eventManager.js';

const activeBodyClass = 'has-header-menu-active';

export default (root = document) => {
  const burgers = root.querySelectorAll('[data-burger]');

  if (!burgers.length) return;

  burgers.forEach((burger) => {
    if (burger.dataset.burgerInitialized === 'true') {
      return;
    }

    const header = burger.closest('header');
    const menu = header?.querySelector('[data-burger-menu]');

    if (!header || !menu) return;

    burger.dataset.burgerInitialized = 'true';

    const ariaLabelOpen = burger.getAttribute('aria-label');
    const { ariaLabelClose } = burger.dataset;
    const isOpen = () => menu.classList.contains('is-active');
    const closeButtons = menu.querySelectorAll('[data-burger-close]');

    const open = () => {
      burger.setAttribute('aria-expanded', 'true');
      burger.setAttribute('aria-label', ariaLabelClose);
      burger.classList.add('is-active');
      menu.classList.add('is-animated', 'is-active');
      header.classList.add('is-menu-active');
      document.body.classList.add(activeBodyClass);
    };

    const close = () => {
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', ariaLabelOpen);
      burger.classList.remove('is-active');
      menu.classList.add('is-animated');
      menu.classList.remove('is-active');
      header.classList.remove('is-menu-active');
      document.body.classList.remove(activeBodyClass);
    };

    const toggle = () => {
      if (isOpen()) {
        close();
      } else {
        open();
      }
    };

    menu.addEventListener('transitionend', (e) => {
      if (e.propertyName === 'translate') {
        menu.classList.remove('is-animated');
      }
    });

    burger.addEventListener('click', (e) => {
      e.stopPropagation();
      toggle();
    });

    closeButtons.forEach((btn) => {
      btn.addEventListener('click', close);
    });

    eventManager.register('click', (e) => {
      if (!burger.isConnected || !menu.isConnected) {
        return;
      }

      if (isOpen()) {
        const clickedBurger = e.target.closest('[data-burger]');
        const clickedMenu = e.target.closest('[data-burger-menu]');
        const clickedPopup = e.target.closest('[data-popup-content]');

        if (!clickedBurger && !clickedMenu && !clickedPopup) {
          close();
        }
      }
    }, 'burger');

    eventManager.register('keydown', (e) => {
      if (!burger.isConnected || !menu.isConnected) {
        return;
      }

      if (e.key === 'Escape' && isOpen()) {
        close();
      }
    }, 'burger');
  });
};
