export const routes = {
  home: '/',
  events: '/events',
  event: (eventId: string) => `/events/${eventId}`,
  order: (orderId: string) => `/orders/${orderId}`,
  tickets: '/tickets',
  organizer: '/organizer',
  eventSales: (eventId: string) => `/organizer/events/${eventId}`,
  operator: '/operator',
  deadLetters: '/operator/dead-letters',
  paymentReviews: '/operator/payment-reviews',
  lab: '/lab',
  about: '/about',
} as const;
