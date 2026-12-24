import { useEffect, useRef } from 'react';

/** The result of an action whose button went away. It takes the focus, so it is read aloud. */
export function Notice({ children }: { children: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <p ref={ref} tabIndex={-1} className="rounded-lg border-2 border-primary bg-card p-4">
      {children}
    </p>
  );
}
