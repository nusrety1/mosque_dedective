export const queryKeys = {
  home: ['home'] as const,
  mosques: (filters?: Record<string, unknown>) => ['mosques', filters ?? {}] as const,
  mosque: (slug: string) => ['mosque', slug] as const,
  reviews: (mosqueId: string) => ['reviews', mosqueId] as const,
  suggestions: (mosqueId: string) => ['suggestions', mosqueId] as const,
  myReviews: ['my-reviews'] as const,
  mySuggestions: ['my-suggestions'] as const,
  leaderboards: ['leaderboards'] as const,
  reviewableMosques: ['reviewable-mosques'] as const,
  prayerTimes: (scope: string, location: string) => ['prayer-times', scope, location] as const,
};
