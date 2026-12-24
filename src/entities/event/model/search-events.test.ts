import { expect, test } from 'vitest';

import { EVENT } from '@tests/fixtures';

import { searchEvents } from './search-events';

const events = ['Función Ágil', 'Festival'].map((name) => ({ ...EVENT, name }));

test.each([
  ['', ['Función Ágil', 'Festival']],
  ['FUNCION', ['Función Ágil']],
  [' ágil ', ['Función Ágil']],
  ['f', ['Función Ágil', 'Festival']],
  ['rock', []],
])('searching %j', (text, expected) => {
  expect(searchEvents(events, text).map(({ name }) => name)).toEqual(expected);
});
