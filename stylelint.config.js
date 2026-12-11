/** @type {import('stylelint').Config} */
export default {
  extends: [
    'stylelint-config-standard',
    'stylelint-config-standard-scss',
    'stylelint-config-recess-order',
  ],
  rules: {
    'at-rule-descriptor-value-no-unknown': null,
    'no-empty-source': null,
    'at-rule-empty-line-before': [
      'always',
      {
        except: [
          'first-nested',
        ],
        ignore: [
          'after-comment',
          'blockless-after-blockless',
        ],
        ignoreAtRules: [
          'else',
        ],
      },
    ],
    'selector-class-pattern': null,
    'custom-property-pattern': '^([a-z][a-z0-9]*)((--|-)[a-z0-9]+)*$',
    'declaration-property-value-no-unknown': null,
    'no-descending-specificity': null,
  },
};
