/* Configuratie voor deze repo zelf: de gedeelde regels, met uitzonderingen voor de bron van de tokens. */
import basis from './stylelint-config.mjs';

export default {
  ...basis,
  ignoreFiles: ['node_modules/**'],
  overrides: [
    {
      // tokens.css is de enige plek waar kleuren en lettertypes mogen worden gedefinieerd.
      files: ['tokens.css', 'v2/tokens.css'],
      rules: {
        'color-no-hex': null,
        'color-named': null,
        'function-disallowed-list': null,
        'scale-unlimited/declaration-strict-value': null,
      },
    },
    {
      // Onze eigen componenten gebruiken alleen fs-klassen (BEM-achtig) en is-toestanden.
      files: ['components.css'],
      rules: {
        'selector-class-pattern': [
          '^(fs-[a-z0-9]+(-[a-z0-9]+)*(__[a-z0-9]+(-[a-z0-9]+)*)?(--[a-z0-9]+(-[a-z0-9]+)*)?|is-[a-z]+(-[a-z]+)*)$',
          { message: 'Klassen in components.css beginnen met "fs-" (of "is-" voor een toestand).' },
        ],
      },
    },
    {
      // v2: dezelfde tokenregels, met fk-klassen. De systeemkleuren zijn er alleen voor hoog contrast (forced-colors).
      files: ['v2/components.css'],
      rules: {
        'selector-class-pattern': [
          '^(fk-[a-z0-9]+(-[a-z0-9]+)*(__[a-z0-9]+(-[a-z0-9]+)*)?(--[a-z0-9]+(-[a-z0-9]+)*)?|is-[a-z]+(-[a-z]+)*)$',
          { message: 'Klassen in v2/components.css beginnen met "fk-" (of "is-" voor een toestand).' },
        ],
        'scale-unlimited/declaration-strict-value': [
          basis.rules['scale-unlimited/declaration-strict-value'][0],
          {
            ...basis.rules['scale-unlimited/declaration-strict-value'][1],
            ignoreValues: [
              ...basis.rules['scale-unlimited/declaration-strict-value'][1].ignoreValues,
              'Highlight', 'HighlightText', 'CanvasText', 'ButtonText', 'ButtonFace', 'GrayText',
            ],
          },
        ],
      },
    },
  ],
};
