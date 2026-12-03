import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolveTokens, render } from './generate-tokens.mjs';

const source = JSON.parse(await readFile(new URL('../packages/design-tokens/tokens/foundations.json', import.meta.url)));
const tokens = resolveTokens(source);
function luminance(hex) {
  const rgb = hex.slice(1).match(/../g).map(c => parseInt(c, 16) / 255)
    .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}
const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);
test('rejects cycles, missing references, bad values and mismatched aliases', () => {
  assert.throws(() => resolveTokens({ a: { $type: 'color', $value: '{a}' } }), /cycle/);
  assert.throws(() => resolveTokens({ a: { $type: 'color', $value: '{missing}' } }));
  assert.throws(() => resolveTokens({ a: { $type: 'color', $value: '#oops' } }), /Invalid/);
  assert.throws(() => resolveTokens({ a: { $type: 'dimension', $value: -1 } }), /Invalid/);
  assert.throws(() => resolveTokens({ a: { $type: 'color', $value: '{b}' }, b: { $type: 'number', $value: 2 } }), /mismatch/);
});
test('generation is independent of source property order', () => {
  assert.deepEqual(render(source), render(Object.fromEntries(Object.entries(source).reverse())));
});
for (const theme of ['light', 'dark']) {
  test(`${theme} theme text pairs meet AA contrast and control outlines meet 3:1`, () => {
    const value = name => tokens[`theme.${theme}.${name}`].value;
    for (const background of ['surface', 'background', 'surfaceMuted']) {
      for (const text of ['foreground', 'secondaryText', 'mutedText']) {
        const ratio = contrast(value(text), value(background));
        assert.ok(ratio >= 4.5, `${theme} ${text}/${background}: ${ratio}`);
      }
      assert.ok(contrast(value('focus'), value(background)) >= 3);
      assert.ok(contrast(value('inputBorder'), value(background)) >= 3);
    }
    for (const [foreground, background] of [['onPrimary', 'primary'], ['danger', 'dangerSurface'], ['onDanger', 'danger']]) {
      assert.ok(contrast(value(foreground), value(background)) >= 4.5, `${theme}: ${foreground}/${background}`);
    }
    for (const tone of ['success', 'warning', 'danger', 'information', 'neutral']) {
      assert.ok(contrast(value(`${tone}Foreground`), value(`${tone}Background`)) >= 4.5, `${theme}: ${tone}`);
    }
  });
}
