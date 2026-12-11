import { readFileSync } from 'node:fs';
import { relative } from 'node:path';

import { normalizePath } from 'vite';

import { getFilesByExtensions } from './files.js';

export const themeImagesPlugin = ({ imagesRoot, imageExtensions, themeRoot }) => {
  return {
    name: 'theme:images',
    apply: 'build',
    buildStart() {
      getFilesByExtensions(imagesRoot, imageExtensions).forEach((imagePath) => {
        const sourcePath = normalizePath(relative(themeRoot, imagePath));

        this.emitFile({
          type: 'asset',
          name: sourcePath,
          originalFileName: sourcePath,
          source: readFileSync(imagePath),
        });
      });
    },
  };
};
