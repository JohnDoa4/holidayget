const FILE_INPUT_SELECTOR = '.wpcf7-file';
const WRAP_SELECTOR = '.wpcf7-form-control-wrap';
const REMOVE_CLASS = 'wpcf7-file-remove';
const SELECTED_CLASS = 'is-file-selected';

let initialized = false;

const getWrap = (input) => input.closest(WRAP_SELECTOR);

const getFileLabel = (input) => {
  const { files } = input;

  if (!files || files.length === 0) {
    return '';
  }

  if (files.length > 1) {
    return `${files.length} files selected`;
  }

  return files[0]?.name || '';
};

const getFileExtension = (fileName) => {
  const parts = fileName.toLowerCase().split('.');

  return parts.length > 1 ? `.${parts.pop()}` : '';
};

const matchesAcceptToken = (file, token) => {
  const accept = token.trim().toLowerCase();
  if (!accept) return true;

  if (accept.startsWith('.')) {
    return getFileExtension(file.name) === accept;
  }

  if (accept.endsWith('/*')) {
    return file.type.toLowerCase().startsWith(accept.slice(0, -1));
  }

  return file.type.toLowerCase() === accept;
};

const matchesAcceptedFile = (input) => {
  const { files } = input;
  const acceptTokens = input.accept.split(',').map((token) => token.trim()).filter(Boolean);

  if (!files || files.length === 0 || acceptTokens.length === 0) {
    return true;
  }

  return Array.from(files).every((file) => (
    acceptTokens.some((token) => matchesAcceptToken(file, token))
  ));
};

const ensureRemoveButton = (wrap) => {
  let button = wrap.querySelector(`.${REMOVE_CLASS}`);

  if (!button) {
    button = document.createElement('button');
    button.className = REMOVE_CLASS;
    button.type = 'button';
    button.setAttribute('aria-label', '×');
    button.hidden = true;
    wrap.append(button);
  }

  return button;
};

const clearState = (input, { clearValue = false } = {}) => {
  if (clearValue) {
    input.value = '';
  }

  const wrap = getWrap(input);
  if (!wrap) return;

  wrap.classList.remove(SELECTED_CLASS);
  wrap.removeAttribute('data-file-name');
  const removeButton = wrap.querySelector(`.${REMOVE_CLASS}`);
  if (removeButton) {
    removeButton.hidden = true;
  }
};

const syncInput = (input) => {
  const wrap = getWrap(input);
  if (!wrap) return;

  const label = getFileLabel(input);

  if (!label || !matchesAcceptedFile(input)) {
    clearState(input);
    return;
  }

  wrap.classList.add(SELECTED_CLASS);
  wrap.dataset.fileName = label;
  ensureRemoveButton(wrap).hidden = false;
};

const resetFormFileInputs = (form) => {
  form.querySelectorAll(FILE_INPUT_SELECTOR).forEach((input) => {
    clearState(input, { clearValue: true });
  });
};

export default () => {
  if (initialized) return;

  document.addEventListener('change', (event) => {
    const input = event.target.closest(FILE_INPUT_SELECTOR);
    if (!input) return;

    syncInput(input);
  });

  document.addEventListener('click', (event) => {
    const button = event.target.closest(`.${REMOVE_CLASS}`);
    if (!button) return;

    const wrap = button.closest(WRAP_SELECTOR);
    const input = wrap?.querySelector(FILE_INPUT_SELECTOR);
    if (!input) return;

    event.preventDefault();
    clearState(input, { clearValue: true });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    input.focus();
  });

  document.addEventListener('reset', (event) => {
    window.setTimeout(() => resetFormFileInputs(event.target), 0);
  }, true);

  document.addEventListener('wpcf7mailsent', (event) => {
    if (event.target instanceof HTMLFormElement) {
      resetFormFileInputs(event.target);
    }
  });

  document.querySelectorAll(FILE_INPUT_SELECTOR).forEach(syncInput);
  initialized = true;
};
