# Правила работы с Front Vite

## Структура и команды

Это самостоятельная сборка HTML/SCSS/JavaScript без WordPress. Разметка находится в `index.html`, исходники — в `src/`, настройки и плагины Vite — в `vite.config.js` и `vite/`. Запускайте `npm install`, затем `npm run dev`. Перед передачей изменений выполните `npm run lint` и `npm run build`; результат сборки находится в `dist/`.

## SCSS, миксины и медиазапросы

В начале SCSS-файла подключайте общие функции и миксины:

```scss
@use "abstracts" as *;
```

Путь `abstracts` доступен через `loadPaths` в Vite. Повторно подключайте модули через `@use`, не добавляйте глобальный `@import`.

- Точки адаптива и их значения в пикселях задаются в `src/styles/abstracts/media.scss`: `phone-small` 320, `phone-mid` 375, `phone-reg` 414, `phone-big` 480, `tablet-small` 768, `tablet-mid` 960, `tablet-reg` 1024, `desktop-small` 1280, `desktop-mid` 1366, `desktop-reg` 1440, `desktop-big` 1600, `desktop-large` 1920.
- Используйте миксин `@include media(">=tablet-small") { ... }`. Допустимы операторы `>=`, `>`, `<=`, `<`; несколько условий передаются аргументами и объединяются через `and`, например `@include media(">=tablet-small", "<desktop-small")`.
- `fluid-calc($min, $max)` плавно меняет значение между ширинами 375 и 1440 px. `fluid-clamp($min, $max)` ограничивает его указанными минимумом и максимумом. Аргументы можно задавать числами в px или значениями с единицей `px`.
- Общие миксины из `mixins.scss`: `font-face`, `size`, `container-max-width`, `visually-hidden`, `stretched-link`, `hide-scrollbar`, `hover-focus`, `link-hover-accent`, `abs-center`, `hover-underline`, `arrow`, `truncate-text`. Перед созданием нового миксина проверьте, подходит ли существующий.
- Для интерактивных hover-состояний используйте `hover-focus`, чтобы сохранить стиль для `:focus-visible`. Для адаптива используйте карту брейкпоинтов, не дублируйте произвольные ширины без причины.

Пример fluid-отступа и адаптивного правила:

```scss
@use "abstracts" as *;

.card {
  padding: fluid-clamp(16, 32);

  @include media(">=tablet-small") {
    display: grid;
  }
}
```

## SVG-спрайты

- Одноцветные иконки добавляйте в `src/svg-sprites/mono/`, многоцветные — в `src/svg-sprites/multi/`. Имя файла без `.svg` становится ID символа; используйте уникальные имена в каждой группе.
- В mono-иконках SVG-плагин удаляет исходные атрибуты `fill` и `stroke`, чтобы цвет задавался стилями. Для линейной иконки задавайте `fill: none; stroke: currentColor`; для залитой — `fill: currentColor; stroke: none`. Размер задавайте CSS-свойствами `width` и `height`.
- В multi-иконках исходные `fill` и `stroke` сохраняются. Не переносите такие изображения в mono, если их цвета должны оставаться разными.
- После `npm run build` спрайты появляются в `dist/sprites/` с хешем в имени. ID смотрите по имени исходного SVG; используйте его как фрагмент `#id` в ссылке `<use>`. Не фиксируйте хешированное имя в исходной разметке: берите текущий файл из `dist/manifest.json`.
- Декоративные иконки помечайте `aria-hidden="true"` и `focusable="false"`; для значимых задавайте доступное имя через `aria-label` или `<title>`.

Пример разметки после определения имени sprite-файла из manifest:

```html
<svg class="icon icon--stroke" aria-hidden="true" focusable="false">
  <use href="/sprites/sprite-mono-<hash>.svg#arrow-border-stroke"></use>
</svg>
```

```scss
.icon {
  width: 1em;
  height: 1em;

  &--stroke {
    fill: none;
    stroke: currentColor;
  }

  &--fill {
    fill: currentColor;
    stroke: none;
  }
}
```

## Стиль и безопасность

Соблюдайте ESLint/Stylelint: два пробела в JavaScript, вложенный SCSS/BEM и существующий порядок стилей. Не добавляйте домены и абсолютные пути конкретной машины в исходники. Не коммитьте `.env.local`, приватные ключи, `node_modules/` или `dist/`.
