import { readFileSync } from 'node:fs';
import { basename, relative } from 'node:path';

import SVGSpriter from 'svg-sprite';
import { normalizePath } from 'vite';

import { getFilesByExtensions } from './files.js';

const getSvgoPlugins = (removeAttrs, overrides = {}) => [
  {
    name: 'preset-default',
    params: {
      overrides: {
        cleanupIds: {
          minify: false,
        },
        mergePaths: false,
        removeUnknownsAndDefaults: {
          defaultAttrs: false,
        },
        removeViewBox: false,
        ...overrides,
      },
    },
  },
  {
    name: 'removeAttrs',
    params: {
      attrs: removeAttrs,
    },
  },
];

const compileSprite = async ({ files, root, spriteName, svgoPlugins }) => {
  const spriter = new SVGSpriter({
    dest: '.',
    shape: {
      id: {
        generator: (name) => basename(name, '.svg'),
      },
      transform: [
        {
          svgo: {
            plugins: svgoPlugins,
          },
        },
      ],
    },
    svg: {
      dimensionAttributes: false,
      doctypeDeclaration: false,
      namespaceClassnames: false,
      namespaceIDs: false,
      xmlDeclaration: false,
    },
    mode: {
      symbol: {
        dest: '.',
        sprite: spriteName,
      },
    },
  });

  files.forEach((file) => {
    spriter.add(file, normalizePath(relative(root, file)), readFileSync(file, 'utf8'));
  });

  const { result } = await spriter.compileAsync();
  const sprite = result.symbol?.sprite;

  if (!sprite) {
    throw new Error(`SVG sprite "${spriteName}" was not generated.`);
  }

  return sprite.contents;
};

// pages refer to a sprite as `__sprite-mono__#icon-name`; the real file name is put in by the plugin
const SPRITE_TOKEN = /__sprite-(mono|multi)__/g;

export const themeSvgSpritesPlugin = ({ monoRoot, multiRoot }) => {
  const svgExtensions = new Set(['.svg']);
  const spriteGroups = [
    {
      root: monoRoot,
      spriteName: 'sprite-mono.svg',
      sourceName: 'src/svg-sprites/mono.svg',
      svgoPlugins: getSvgoPlugins(['class', 'data-name', 'fill', 'stroke']),
    },
    {
      root: multiRoot,
      spriteName: 'sprite-multi.svg',
      sourceName: 'src/svg-sprites/multi.svg',
      svgoPlugins: getSvgoPlugins(['class', 'data-name'], {
        removeUselessStrokeAndFill: false,
      }),
    },
  ];
  let isBuild = false;

  return {
    name: 'theme:svg-sprites',
    configResolved(config) {
      isBuild = config.command === 'build';
    },
    // the dev server compiles a sprite on request
    configureServer(server) {
      spriteGroups.forEach((spriteGroup) => {
        server.middlewares.use(`/sprites/${spriteGroup.spriteName}`, async (request, response, next) => {
          try {
            const files = getFilesByExtensions(spriteGroup.root, svgExtensions);
            const sprite = await compileSprite({ ...spriteGroup, files });

            response.setHeader('Content-Type', 'image/svg+xml');
            response.end(sprite);
          } catch (error) {
            next(error);
          }
        });
      });
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, context) {
        return html.replace(SPRITE_TOKEN, (token, group) => {
          if (!context.bundle) {
            return `/sprites/sprite-${group}.svg`;
          }

          const asset = Object.keys(context.bundle)
            .find((fileName) => fileName.startsWith(`sprites/sprite-${group}-`));

          if (!asset) {
            throw new Error(`SVG sprite "${group}" is used in a page but was not built.`);
          }

          return `./${asset}`;
        });
      },
    },
    async buildStart() {
      if (!isBuild) {
        return;
      }

      await Promise.all(spriteGroups.map(async (spriteGroup) => {
        const files = getFilesByExtensions(spriteGroup.root, svgExtensions);

        if (files.length === 0) {
          return;
        }

        files.forEach((file) => {
          this.addWatchFile(file);
        });

        this.emitFile({
          type: 'asset',
          name: `sprites/${spriteGroup.spriteName}`,
          originalFileName: spriteGroup.sourceName,
          source: await compileSprite({
            files,
            root: spriteGroup.root,
            spriteName: spriteGroup.spriteName,
            svgoPlugins: spriteGroup.svgoPlugins,
          }),
        });
      }));
    },
  };
};
