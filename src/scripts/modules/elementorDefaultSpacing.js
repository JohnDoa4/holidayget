const DEFAULT_SPACING_CLASSES = {
  paddingTop: {
    control: '_padding',
    side: 'top',
    className: 'has-default-padding-top',
  },
  paddingBottom: {
    control: '_padding',
    side: 'bottom',
    className: 'has-default-padding-bottom',
  },
  marginTop: {
    control: '_margin',
    side: 'top',
    className: 'has-default-margin-top',
  },
  marginBottom: {
    control: '_margin',
    side: 'bottom',
    className: 'has-default-margin-bottom',
  },
};

const boundElements = new WeakSet();

const getElementorFrontend = () => window.elementorFrontend || null;

const getElementModel = ($scope) => {
  const elementorFrontend = getElementorFrontend();
  const modelCid = $scope.data('model-cid');

  if (!modelCid || !elementorFrontend?.config?.elements?.data?.[modelCid]) {
    return null;
  }

  return elementorFrontend.config.elements.data[modelCid];
};

const normalizeValue = (value) => {
  if (value && typeof value.toJSON === 'function') {
    return value.toJSON();
  }

  return value;
};

const hasDimensionSideValue = (settings, controlName, side) => (
  Object.entries(settings).some(([name, rawValue]) => {
    if (name !== controlName && !name.startsWith(`${controlName}_`)) {
      return false;
    }

    const value = normalizeValue(rawValue);

    if (!value || typeof value !== 'object') {
      return false;
    }

    return value[side] !== undefined && String(value[side]) !== '';
  })
);

const removeDefaultSpacingClasses = (element) => {
  Object.values(DEFAULT_SPACING_CLASSES).forEach(({ className }) => {
    element.classList.remove(className);
  });
};

const syncDefaultSpacingClasses = ($scope) => {
  if (!$scope.find('.widget-spacing').length) {
    return;
  }

  const model = getElementModel($scope);

  if (!model?.attributes) {
    return;
  }

  const settings = model.attributes;
  const element = $scope[0];

  removeDefaultSpacingClasses(element);

  Object.values(DEFAULT_SPACING_CLASSES).forEach((config) => {
    if (!hasDimensionSideValue(settings, config.control, config.side)) {
      element.classList.add(config.className);
    }
  });
};

const bindModelChange = ($scope) => {
  const element = $scope[0];

  if (boundElements.has(element)) {
    return;
  }

  const model = getElementModel($scope);

  if (!model || typeof model.on !== 'function') {
    return;
  }

  boundElements.add(element);
  model.on('change', () => syncDefaultSpacingClasses($scope));
};

export default ($scope) => {
  const elementorFrontend = getElementorFrontend();

  if (!elementorFrontend?.isEditMode?.()) {
    return;
  }

  syncDefaultSpacingClasses($scope);
  bindModelChange($scope);
};
