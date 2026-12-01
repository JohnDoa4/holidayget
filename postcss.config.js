import autoprefixer from 'autoprefixer';
import pxtorem from 'postcss-pxtorem';
import sortMediaQueries from 'postcss-sort-media-queries';

export default {
  plugins: [
    autoprefixer(),
    pxtorem({
      propList: ['*'],
      mediaQuery: true,
      minPixelValue: 2,
      exclude: /node_modules/i,
    }),
    sortMediaQueries({
      sort: 'desktop-first',
    }),
  ],
};
