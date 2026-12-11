import eventManager from '../utils/eventManager.js';

let initialized = false;
let isLock = false;
let activePopup = null;
let activeTrigger = null;

const POPUP_CLOSED_EVENT = 'popup:closed';

const getPopup = (id) => {
  if (!id) return null;

  return Array.from(document.querySelectorAll('[data-popup]')).find((popup) => (
    popup.dataset.popup === id
  )) || null;
};

const dispatchPopupClosedEvent = (popup) => {
  popup.dispatchEvent(new CustomEvent(POPUP_CLOSED_EVENT, {
    bubbles: true,
    detail: { popup },
  }));
};

const resetContactForms = (popup) => {
  popup.querySelectorAll('.wpcf7-form').forEach((form) => {
    if (form instanceof HTMLFormElement) {
      form.reset();
    }
  });
};

const finishClose = (popup) => {
  popup.classList.remove('is-closing', 'is-active', 'is-success');
  popup.setAttribute('aria-hidden', 'true');
  resetContactForms(popup);
  dispatchPopupClosedEvent(popup);
  activePopup = null;
  isLock = false;

  if (activeTrigger?.isConnected) {
    activeTrigger.focus();
  }

  activeTrigger = null;
};

const open = (popup, trigger = null) => {
  if (!popup || isLock) return;

  popup.classList.add('is-active');
  popup.setAttribute('aria-hidden', 'false');

  activePopup = popup;
  activeTrigger = trigger;
};

const close = (popup) => {
  if (!popup || isLock) return;

  isLock = true;

  popup.classList.add('is-closing');

  const onTransitionEnd = (e) => {
    if (e.target !== popup) return;

    popup.removeEventListener('transitionend', onTransitionEnd);
    finishClose(popup);
  };

  popup.addEventListener('transitionend', onTransitionEnd);

  window.setTimeout(() => {
    if (popup.classList.contains('is-closing')) {
      popup.removeEventListener('transitionend', onTransitionEnd);
      finishClose(popup);
    }
  }, 500);
};

export default (root = document) => {
  const popups = root.querySelectorAll('[data-popup]');
  if (!popups.length || initialized) return;

  popups.forEach((popup) => {
    popup.setAttribute('aria-hidden', popup.classList.contains('is-active') ? 'false' : 'true');
  });

  eventManager.register('click', (e) => {
    const openButton = e.target.closest('[data-popup-open]');

    if (openButton) {
      const popup = getPopup(openButton.dataset.popupOpen);

      if (popup) {
        e.preventDefault();
        open(popup, openButton);
      }

      return;
    }

    const closeButton = e.target.closest('[data-popup-close]');

    if (closeButton) {
      e.preventDefault();
      close(closeButton.closest('[data-popup]') || activePopup);
      return;
    }

    if (e.target.matches('[data-popup]')) {
      close(activePopup);
    }
  }, 'popup');

  eventManager.register('keydown', (e) => {
    if (e.key === 'Escape' && activePopup) {
      close(activePopup);
    }
  }, 'popup');

  initialized = true;
};
