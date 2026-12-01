import { readFileSync } from 'node:fs';
import { basename, relative } from 'node:path';

import { normalizePath } from 'vite';

import { getFiles } from './files.js';

export const themeResourcesPlugin = ({ resourcesRoot, themeRoot }) => {
  return {
    name: 'theme:resources',
    apply: 'build',
    buildStart() {
      getFiles(resourcesRoot)
        .filter((resourcePath) => basename(resourcePath) !== '.gitkeep')
        .forEach((resourcePath) => {
          const sourcePath = normalizePath(relative(themeRoot, resourcePath));

          this.addWatchFile(resourcePath);
          this.emitFile({
            type: 'asset',
            name: sourcePath,
            originalFileName: sourcePath,
            source: readFileSync(resourcePath),
          });
        });
    },
  };
};
