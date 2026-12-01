import { readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';

/*
  Shared parts of the pages (src/partials/<name>.html), put into the HTML by the dev server and the build.

  In a page:
    <!-- @include header -->
    <!-- @include header current="shop.html" -->   marks the links to that page with aria-current="page"
    <!-- @include header exit -->                  keeps the blocks between <!-- @if exit --> and <!-- @endif -->
*/
const INCLUDE = /<!-- @include ([\w-]+)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*-->/g;
const ATTRIBUTE = /([\w-]+)(?:="([^"]*)")?/g;
const CONDITION = /[ \t]*<!-- @if ([\w-]+) -->\r?\n([\s\S]*?)[ \t]*<!-- @endif -->\r?\n/g;
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const render = (partialsRoot, name, attributes) => {
  const source = readFileSync(resolve(partialsRoot, `${name}.html`), 'utf8').replace(/\r?\n$/, '');
  const options = Object.fromEntries(
    [...attributes.matchAll(ATTRIBUTE)].map(([, key, value]) => [key, value ?? true]),
  );
  const html = source.replace(CONDITION, (whole, option, block) => (options[option] ? block : ''));

  if (!options.current) {
    return html;
  }

  const link = new RegExp(`(<a\\b[^>]*?\\shref="${escapeRegExp(options.current)}")`, 'g');

  if (!link.test(html)) {
    throw new Error(`Partial "${name}" has no link to "${options.current}".`);
  }

  return html.replace(link, '$1 aria-current="page"');
};

export const themePartialsPlugin = ({ partialsRoot }) => {
  return {
    name: 'theme:partials',
    transformIndexHtml: {
      // before Vite reads the page, so the pictures and links of a partial are processed like the page's own
      order: 'pre',
      handler(html) {
        return html.replace(INCLUDE, (whole, name, attributes) => render(partialsRoot, name, attributes));
      },
    },
    configureServer(server) {
      server.watcher.add(partialsRoot);
      server.watcher.on('change', (file) => {
        if (resolve(file).startsWith(`${partialsRoot}${sep}`)) {
          server.ws.send({ type: 'full-reload' });
        }
      });
    },
  };
};
