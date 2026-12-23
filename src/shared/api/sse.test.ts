import { describe, expect, test, vi } from 'vitest';

import { createSseParser, readSse, type SseMessage } from './sse';

function parse(...chunks: string[]): SseMessage[] {
  const messages: SseMessage[] = [];
  const feed = createSseParser((message) => messages.push(message));
  chunks.forEach(feed);
  return messages;
}

const wire = 'id: 3\nevent: order\ndata: {"a":1}\n\n';
const message = { id: '3', event: 'order', data: '{"a":1}' };

describe('createSseParser', () => {
  test('reads a message', () => {
    expect(parse(wire)).toEqual([message]);
  });

  test('gives the same result wherever the text is cut', () => {
    expect(parse(...Array.from(wire))).toEqual([message]);
  });

  test('reads several messages in one chunk, and does not mix them', () => {
    expect(parse(`${wire}data: second\n\n`)).toEqual([
      message,
      { id: '3', event: 'message', data: 'second' },
    ]);
  });

  test('waits for the blank line', () => {
    expect(parse('data: half\n')).toEqual([]);
  });

  test('ignores comments, unknown fields and messages without data', () => {
    expect(parse(': keep-alive\n\n', 'retry: 5\n\n', 'event: order\n\n')).toEqual([]);
    expect(parse('retry: 5\ndata: x\n\n')).toEqual([{ id: null, event: 'message', data: 'x' }]);
  });

  test('forgets the event name of a message without data', () => {
    expect(parse('event: order\n\ndata: x\n\n')).toEqual([
      { id: null, event: 'message', data: 'x' },
    ]);
  });

  test('accepts Windows line ends, long data and values without a space', () => {
    expect(parse('id:1\r\ndata:one\r\ndata:  two\r\n\r\n')).toEqual([
      { id: '1', event: 'message', data: 'one\n two' },
    ]);
  });

  test('accepts a field without a colon', () => {
    expect(parse('data\n\n')).toEqual([{ id: null, event: 'message', data: '' }]);
  });

  test('keeps a carriage return and spaces inside a value', () => {
    expect(parse('data: a\rb c\n\n')[0]?.data).toBe('a\rb c');
    expect(parse('data:a b\n\n')[0]?.data).toBe('a b');
  });
});

describe('readSse', () => {
  const bytes = new TextEncoder().encode('data: ñandú\n\n: ping\n\n');

  test('joins characters cut between chunks and reports every chunk', async () => {
    const onMessage = vi.fn();
    const onActivity = vi.fn();
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, 7)); // Half of the ñ.
        controller.enqueue(bytes.slice(7));
        controller.close();
      },
    });
    await readSse(body, { onMessage, onActivity });
    expect(onMessage).toHaveBeenCalledExactlyOnceWith({
      id: null,
      event: 'message',
      data: 'ñandú',
    });
    expect(onActivity).toHaveBeenCalledTimes(2);
  });

  test('rejects when the connection breaks', async () => {
    const body = new ReadableStream<Uint8Array>({
      start: (controller) => controller.error(new Error('broken')),
    });
    await expect(readSse(body, { onMessage: vi.fn(), onActivity: vi.fn() })).rejects.toThrow(
      'broken',
    );
  });

  test('closes the connection when a message cannot be handled', async () => {
    const cancel = vi.fn();
    const body = new ReadableStream<Uint8Array>({
      start: (controller) => controller.enqueue(bytes),
      cancel,
    });
    const onMessage = () => {
      throw new Error('bad message');
    };
    await expect(readSse(body, { onMessage, onActivity: vi.fn() })).rejects.toThrow('bad message');
    expect(cancel).toHaveBeenCalledOnce();
  });
});
