import { expect, test } from 'vitest';

import { moveFocus } from './move-focus';

const lengths = [3, 1, 3];

test.each([
  ['ArrowRight', [0, 1], [0, 2]],
  ['ArrowRight', [0, 2], [0, 2]],
  ['ArrowLeft', [0, 1], [0, 0]],
  ['ArrowLeft', [2, 0], [2, 0]],
  ['ArrowDown', [0, 2], [1, 0]], // The next row is shorter.
  ['ArrowDown', [1, 0], [2, 0]],
  ['ArrowDown', [2, 1], [2, 1]],
  ['ArrowUp', [2, 2], [1, 0]],
  ['ArrowUp', [0, 1], [0, 1]],
  ['Home', [2, 2], [2, 0]],
  ['End', [2, 0], [2, 2]],
  ['Ctrl+Home', [2, 2], [0, 0]],
  ['Ctrl+End', [0, 0], [2, 2]],
])('%s from %j goes to %j', (keys, [row, column], [toRow, toColumn]) => {
  const key = keys.replace('Ctrl+', '');
  const from = { row: row!, column: column! };
  expect(moveFocus(from, key, keys !== key, lengths)).toEqual({ row: toRow, column: toColumn });
});

test('leaves other keys to the browser', () => {
  expect(moveFocus({ row: 0, column: 0 }, 'Tab', false, lengths)).toBeNull();
});
