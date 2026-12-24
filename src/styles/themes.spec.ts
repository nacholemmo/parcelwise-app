import css from './themes.css' with { loader: 'text' };

type Theme = Record<string, string>;

function readTheme(name: string): Theme {
  const block = css.split(`[data-theme='${name}'] {`)[1]?.split('}')[0] ?? '';
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, key = '', value = '']) => [key, value]),
  );
}

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(theme: Theme, first: string, second: string): number {
  const [low = 0, high = 0] = [first, second]
    .map((name) => luminance(theme[`color-${name}`] ?? ''))
    .sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
}

const light = readTheme('light');
const dark = readTheme('dark');

// WCAG AA: 4.5 for text, 3 for control borders.
const pairs: [string, string, number][] = [
  ['on-surface', 'background', 4.5],
  ['on-surface', 'surface', 4.5],
  ['on-surface', 'surface-low', 4.5],
  ['on-surface', 'surface-high', 4.5],
  ['on-surface', 'warning-subtle', 4.5],
  ['on-surface-variant', 'background', 4.5],
  ['on-surface-variant', 'surface', 4.5],
  ['on-surface-variant', 'surface-low', 4.5],
  ['primary', 'background', 4.5],
  ['primary', 'surface', 4.5],
  ['primary', 'warning-subtle', 4.5],
  ['on-primary', 'primary', 4.5],
  ['on-primary', 'primary-hover', 4.5],
  ['on-primary-container', 'primary-container', 4.5],
  ['on-secondary-container', 'secondary-container', 4.5],
  ['warning', 'surface', 4.5],
  ['warning', 'warning-subtle', 4.5],
  ['on-warning-container', 'warning-container', 4.5],
  ['error', 'surface', 4.5],
  ['error', 'surface-low', 4.5],
  ['on-error', 'error', 4.5],
  ['on-error', 'error-hover', 4.5],
  ['on-error-container', 'error-container', 4.5],
  ['outline', 'surface', 3],
  ['outline', 'surface-low', 3],
  // The focus ring, on the backgrounds not covered above.
  ['primary', 'surface-low', 3],
  ['primary', 'secondary-container', 3],
];

describe('themes', () => {
  it('define the same variables', () => {
    expect(Object.keys(light).length).toBeGreaterThan(20);
    expect(Object.keys(dark)).toEqual(Object.keys(light));
  });

  describe.each([
    ['light', light],
    ['dark', dark],
  ])('%s', (_name, theme) => {
    it.each(pairs)('%s on %s meets AA', (foreground, background, minimum) => {
      expect(contrast(theme, foreground, background)).toBeGreaterThanOrEqual(minimum);
    });
  });
});
