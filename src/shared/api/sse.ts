export type SseMessage = { id: string | null; event: string; data: string };

/** Turns chunks of text, cut anywhere, into server-sent events. */
export function createSseParser(onMessage: (message: SseMessage) => void) {
  let pending = '';
  let id: string | null = null;
  let event = '';
  let data: string[] = [];

  function readLine(line: string) {
    if (line === '') {
      if (data.length > 0) onMessage({ id, event: event || 'message', data: data.join('\n') });
      event = '';
      data = [];
      return;
    }
    const colon = line.indexOf(':');
    if (colon === 0) return; // A comment, sent only to keep the connection open.
    const field = colon === -1 ? line : line.slice(0, colon);
    const value = colon === -1 ? '' : line.slice(colon + 1).replace(/^ /, '');
    if (field === 'data') data.push(value);
    else if (field === 'event') event = value;
    else if (field === 'id') id = value;
  }

  return (chunk: string) => {
    const lines = (pending + chunk).split('\n');
    pending = lines.pop() ?? '';
    for (const line of lines) readLine(line.replace(/\r$/, ''));
  };
}

type SseHandlers = {
  onMessage: (message: SseMessage) => void;
  /** Runs for every chunk, comments included, so that callers can notice a dead connection. */
  onActivity: () => void;
};

/** Resolves when the server closes the stream. Rejects if the connection breaks. */
export async function readSse(
  body: ReadableStream<Uint8Array>,
  { onMessage, onActivity }: SseHandlers,
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const parse = createSseParser(onMessage);
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      onActivity();
      parse(decoder.decode(value, { stream: true }));
    }
  } finally {
    reader.cancel().catch(() => undefined);
  }
}
