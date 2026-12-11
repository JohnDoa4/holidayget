import { basename, dirname, extname, isAbsolute, resolve } from 'node:path';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { defineConfig, loadEnv, normalizePath } from 'vite';

import { themeImagesPlugin as imagesPlugin } from './vite/images-plugin.js';
import { themePartialsPlugin as partialsPlugin } from './vite/partials-plugin.js';
import { themeResourcesPlugin as resourcesPlugin } from './vite/resources-plugin.js';
import { themeSvgSpritesPlugin as svgSpritesPlugin } from './vite/svg-sprites-plugin.js';

const projectRoot = dirname(fileURLToPath(import.meta.url));
const projectName = basename(projectRoot);
const sourcePaths = {
  images: resolve(projectRoot, 'src/images'),
  resources: resolve(projectRoot, 'src/resources'),
  styles: resolve(projectRoot, 'src/styles'),
  scripts: resolve(projectRoot, 'src/scripts'),
  svgSprites: resolve(projectRoot, 'src/svg-sprites'),
  partials: resolve(projectRoot, 'src/partials'),
};
// every HTML file in the project root is a page
const pages = readdirSync(projectRoot)
  .filter((file) => extname(file) === '.html')
  .map((file) => resolve(projectRoot, file));
// without these targets media queries are written in a form that older iPhones do not read
const buildTargets = ['chrome107', 'edge107', 'firefox104', 'safari15', 'ios15'];
const extensions = {
  images: new Set(['.avif', '.gif', '.jpeg', '.jpg', '.png', '.svg', '.webp']),
  fonts: new Set(['.eot', '.otf', '.ttf', '.woff', '.woff2']),
};
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getGroupedAssetFileName = (outputDirectory, sourcePrefix, assetName) => {
  const relativeAssetName = assetName
    .slice(sourcePrefix.length)
    .replace(/\.[^.]+$/, '');

  return `${outputDirectory}/${relativeAssetName}-[hash][extname]`;
};

const getAssetFileName = (assetInfo) => {
  const assetName = assetInfo.originalFileNames?.[0] ?? assetInfo.names?.[0] ?? assetInfo.name ?? '';
  const normalizedAssetName = normalizePath(assetName);
  const extension = extname(assetName).toLowerCase();

  if (normalizedAssetName.startsWith('src/svg-sprites/')) {
    return '[name]-[hash][extname]';
  }

  if (normalizedAssetName.startsWith('src/resources/')) {
    return getGroupedAssetFileName('resources', 'src/resources/', normalizedAssetName);
  }

  if (extensions.images.has(extension)) {
    if (normalizedAssetName.startsWith('src/images/')) {
      return getGroupedAssetFileName('images', 'src/images/', normalizedAssetName);
    }

    return 'images/[name]-[hash][extname]';
  }

  if (extensions.fonts.has(extension)) {
    if (normalizedAssetName.startsWith('src/fonts/')) {
      return getGroupedAssetFileName('fonts', 'src/fonts/', normalizedAssetName);
    }

    return 'fonts/[name]-[hash][extname]';
  }

  return 'assets/[name]-[hash][extname]';
};

export default defineConfig(({ command, mode }) => {
  const env = command === 'serve' ? loadEnv(mode, projectRoot, '') : {};
  const publicHost = env.VITE_PUBLIC_HOST || projectName;
  const protocol = (env.VITE_PROTOCOL || 'http').toLowerCase();

  if (!['http', 'https'].includes(protocol)) {
    throw new Error('VITE_PROTOCOL in .env.local must be either http or https.');
  }

  let httpsOptions;

  if (protocol === 'https') {
    if (!env.VITE_HTTPS_CERT || !env.VITE_HTTPS_KEY) {
      throw new Error('HTTPS dev mode requires VITE_HTTPS_CERT and VITE_HTTPS_KEY in .env.local.');
    }

    const resolveCertificatePath = (path) => (isAbsolute(path) ? path : resolve(projectRoot, path));

    try {
      httpsOptions = {
        cert: readFileSync(resolveCertificatePath(env.VITE_HTTPS_CERT)),
        key: readFileSync(resolveCertificatePath(env.VITE_HTTPS_KEY)),
      };
    } catch {
      throw new Error('Vite could not read the HTTPS certificate or private key configured in .env.local.');
    }
  }

  return {
    plugins: [
      partialsPlugin({
        partialsRoot: sourcePaths.partials,
      }),
      imagesPlugin({
        imageExtensions: extensions.images,
        imagesRoot: sourcePaths.images,
        themeRoot: projectRoot,
      }),
      svgSpritesPlugin({
        monoRoot: resolve(sourcePaths.svgSprites, 'mono'),
        multiRoot: resolve(sourcePaths.svgSprites, 'multi'),
      }),
      resourcesPlugin({
        resourcesRoot: sourcePaths.resources,
        themeRoot: projectRoot,
      }),
    ],
    // relative paths: the built site also works from a subfolder
    base: './',
    publicDir: false,
    css: {
      preprocessorOptions: {
        scss: {
          loadPaths: [sourcePaths.styles],
        },
      },
    },
    dev: {
      sourcemap: {
        css: true,
      },
    },
    build: {
      target: buildTargets,
      outDir: resolve(projectRoot, 'dist'),
      assetsDir: 'assets',
      manifest: 'manifest.json',
      rollupOptions: {
        input: pages,
        output: {
          assetFileNames: getAssetFileName,
          chunkFileNames: 'assets/[name]-[hash].js',
          entryFileNames: 'assets/[name]-[hash].js',
        },
      },
    },
    server: {
      host: '0.0.0.0',
      port: 5173,
      strictPort: true,
      https: httpsOptions,
      open: `${protocol}://${publicHost}:5173/index.html`,
      allowedHosts: [publicHost],
      // the second version of the layout (../v2, its own dev server on 5174) opens at /v2/ here too
      proxy: {
        '/v2': {
          target: `${protocol}://localhost:5174`,
          changeOrigin: true,
          secure: false,
          ws: true,
        },
      },
      cors: {
        origin: new RegExp(`^https?:\\/\\/${escapeRegExp(publicHost)}(?::\\d+)?$`),
      },
    },
    preview: {
      host: '0.0.0.0',
      port: 4174,
      strictPort: true,
    },
  };
});
