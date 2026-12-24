import { expect, test } from 'vitest';

import { formatPayload } from './dead-letter';

test('indents JSON and leaves the rest as it is', () => {
  expect(formatPayload('{"a":1}')).toBe('{\n  "a": 1\n}');
  expect(formatPayload('\u0000 not json <b>')).toBe('\u0000 not json <b>');
});
