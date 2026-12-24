export const routes = {
  home: '/',
  events: '/events',
  order: (orderId: string) => `/orders/${orderId}`,
  tickets: '/tickets',
  organizer: '/organizer',
  operator: '/operator',
  deadLetters: '/operator/dead-letters',
  about: '/about',
} as const;
