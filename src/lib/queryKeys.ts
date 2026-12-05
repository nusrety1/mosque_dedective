export const queryKeys = {
  home: ['home'] as const,
  mosques: (filters?: Record<string, unknown>) => ['mosques', filters ?? {}] as const,
  mapMosques: (viewport: unknown, filters?: Record<string, unknown>) =>
    ['map-mosques', viewport ?? null, filters ?? {}] as const,
  mosque: (slug: string) => ['mosque', slug] as const,
  reviews: (mosqueId: string) => ['reviews', mosqueId] as const,
  suggestions: (mosqueId: string) => ['suggestions', mosqueId] as const,
  myReviews: ['my-reviews'] as const,
  mySuggestions: ['my-suggestions'] as const,
  leaderboards: ['leaderboards'] as const,
  reviewableMosques: ['reviewable-mosques'] as const,
  prayerTimes: (scope: string, location: string) => ['prayer-times', scope, location] as const,
  adminStats: ['admin', 'stats'] as const,
  adminUsers: ['admin', 'users'] as const,
  adminMosques: (query: string, page = 1) => ['admin', 'mosques', query, page] as const,
  adminReviews: (status: string) => ['admin', 'reviews', status] as const,
  adminSuggestions: (status: string) => ['admin', 'suggestions', status] as const,
};
