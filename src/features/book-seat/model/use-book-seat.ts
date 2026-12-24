import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import { orderKeys, saveOrder } from '@/entities/order';
import { seatKeys, type Seat } from '@/entities/seat';
import { routes } from '@/shared/config';

import { bookSeat } from '../api/book-seat';
import { endAttempt, findAttempt, isRecent, startAttempt, type Attempt } from './attempts';
import { isDefinite, submitBooking, type BookingProgress } from './submit-booking';

/** Books a seat, and continues a purchase that a reload cut short. */
export function useBookSeat(userId: string, eventId: string) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [progress, setProgress] = useState<BookingProgress>({ step: 'sending' });
  const [unanswered, setUnanswered] = useState(() => findAttempt(userId, eventId));

  const { mutate, isPending, error, reset } = useMutation({
    mutationFn: ({ attempt, signal }: { attempt: Attempt; signal: AbortSignal }) =>
      submitBooking({ send: () => bookSeat(attempt), onProgress: setProgress, signal }),
    onSuccess: (order, { attempt, signal }) => {
      endAttempt(attempt);
      saveOrder(queryClient, userId, order);
      void queryClient.invalidateQueries({ queryKey: orderKeys.list(userId), exact: true });
      // Do not take away a user who already went to another page.
      if (!signal.aborted) void navigate(routes.order(order.order_id));
    },
    onError: (cause, { attempt }) => {
      if (isDefinite(cause)) endAttempt(attempt);
      setUnanswered(findAttempt(userId, eventId));
      // Someone else took the seat, or is taking it.
      void queryClient.invalidateQueries({ queryKey: seatKeys.map(eventId) });
    },
  });

  // The page can go away during a wait. The attempt stays saved.
  const lifetime = useRef<AbortController>(null);
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    const attempt = findAttempt(userId, eventId);
    // Waiting one turn lets StrictMode mount twice without sending twice.
    const timer = setTimeout(() => {
      if (attempt && isRecent(attempt)) mutate({ attempt, signal: controller.signal });
    });
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [eventId, mutate, userId]);

  function send(attempt: Attempt) {
    if (lifetime.current) mutate({ attempt, signal: lifetime.current.signal });
  }

  return {
    isPending,
    progress,
    error,
    /** A purchase whose result is unknown. Only repeating it can tell. */
    unanswered: isPending ? undefined : unanswered,
    book: (seat: Seat) =>
      send(startAttempt({ userId, eventId, seatId: seat.seat_id, seatLabel: seat.label })),
    retry: () => {
      if (unanswered) send(unanswered);
    },
    forget: () => {
      endAttempt({ userId, eventId });
      setUnanswered(undefined);
      reset();
    },
    reset,
  };
}
