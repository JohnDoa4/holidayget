import { existsSync, readdirSync, statSync } from 'node:fs';
import { extname, resolve } from 'node:path';

export const getFiles = (directory) => {
  if (!existsSync(directory)) {
    return [];
  }

  return readdirSync(directory)
    .flatMap((item) => {
      const itemPath = resolve(directory, item);

      if (statSync(itemPath).isDirectory()) {
        return getFiles(itemPath);
      }

      return [itemPath];
    })
    .sort();
};

export const getFilesByExtensions = (directory, extensions) => {
  return getFiles(directory)
    .filter((file) => {
      const extension = extname(file).toLowerCase();

      return extensions.has(extension);
    });
};
