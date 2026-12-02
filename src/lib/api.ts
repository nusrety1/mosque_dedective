import { MOSQUES, findMosqueById, findMosqueBySlug } from '@/data/mosques';
import { SUGGESTIONS, getSuggestionsByMosque } from '@/data/suggestions';
import { CURRENT_USER, DEFAULT_LOCATION } from '@/data/users';
import { distanceBetween } from '@/lib/format';
import { isSupabaseConfigured, requireSupabase } from '@/lib/supabase';
import type {
  Mosque,
  MosqueAmenity,
  PlaceType,
  Review,
  ReviewRatings,
  Suggestion,
  VenueType,
} from '@/types';

const delay = (ms = 280) => new Promise((resolve) => setTimeout(resolve, ms));

export interface NearbyMosque extends Mosque {
  distance: number;
}

export type MosqueSort = 'distance_asc' | 'rating_desc' | 'rating_asc' | 'reviews_desc' | 'name_asc';

export interface MosqueFilters {
  query?: string;
  venueType?: VenueType | 'all';
  placeType?: PlaceType | 'all';
  maxRating?: number;
  sort?: MosqueSort;
}

export interface HomeSummary {
  nearby: NearbyMosque[];
  worst: Mosque[];
  mostReviewed: Mosque[];
  cleanest: Mosque[];
  latestReviews: Review[];
  totals: {
    mosques: number;
    reviews: number;
    suggestions: number;
    openSuggestions: number;
  };
}

export interface LeaderboardGroups {
  worst: Mosque[];
  mostReviewed: Mosque[];
  cleanest: Mosque[];
  mostSuggestions: Mosque[];
}

export interface ReviewDraft {
  mosqueId: string;
  ratings: ReviewRatings;
  comment: string;
  photos: string[];
}

export interface SuggestionDraft {
  mosqueId: string;
  type: Suggestion['type'];
  title: string;
  body: string;
}

export interface NewMosqueDraft {
  name: string;
  placeType: PlaceType;
  venueType: VenueType;
  city: string;
  district: string;
  street: string;
  description: string;
  directions: string;
  amenities: MosqueAmenity[];
  lat: number;
  lng: number;
}

/* ------------------------------------------------------------------ */
/* Yardımcılar                                                         */
/* ------------------------------------------------------------------ */

function withDistance(mosque: Mosque, origin = DEFAULT_LOCATION): NearbyMosque {
  return {
    ...mosque,
    distance: distanceBetween(origin, mosque.point),
  };
}

function unwrap<T>(data: unknown, error: { message: string } | null): T {
  if (error) throw new Error(error.message);
  return data as T;
}

/* ------------------------------------------------------------------ */
/* Mock (demo) uygulaması - yapılandırma yoksa kullanılır              */
/* ------------------------------------------------------------------ */

async function mockFetchMosques(filters: MosqueFilters = {}): Promise<NearbyMosque[]> {
  await delay();
  const { query = '', venueType = 'all', placeType = 'all', maxRating, sort = 'distance_asc' } = filters;
  const normalized = query.trim().toLocaleLowerCase('tr-TR');

  const result = MOSQUES.map((mosque) => withDistance(mosque)).filter((mosque) => {
    if (venueType !== 'all' && mosque.venueType !== venueType) return false;
    if (placeType !== 'all' && mosque.placeType !== placeType) return false;
    if (typeof maxRating === 'number' && mosque.ratings.overall > maxRating) return false;
    if (!normalized) return true;
    const haystack = `${mosque.name} ${mosque.address.district} ${mosque.address.street}`.toLocaleLowerCase(
      'tr-TR',
    );
    return haystack.includes(normalized);
  });

  return result.sort((a, b) => {
    switch (sort) {
      case 'rating_desc':
        return b.ratings.overall - a.ratings.overall;
      case 'rating_asc':
        return a.ratings.overall - b.ratings.overall;
      case 'reviews_desc':
        return b.reviewCount - a.reviewCount;
      case 'name_asc':
        return a.name.localeCompare(b.name, 'tr-TR');
      default:
        return a.distance - b.distance;
    }
  });
}

async function mockFetchNearbyMosques(limit = 6): Promise<NearbyMosque[]> {
  const all = await mockFetchMosques({ sort: 'distance_asc' });
  return all.slice(0, limit);
}

async function mockFetchMosqueBySlug(slug: string): Promise<NearbyMosque | null> {
  await delay();
  const mosque = findMosqueBySlug(slug);
  return mosque ? withDistance(mosque) : null;
}

async function mockFetchMosqueReviews(_mosqueId: string): Promise<Review[]> {
  await delay();
  // Gerçek yorum yoksa boş döner; sahte/uydurma yorum üretilmez.
  return [];
}

async function mockFetchMosqueSuggestions(mosqueId: string): Promise<Suggestion[]> {
  await delay();
  return getSuggestionsByMosque(mosqueId);
}

async function mockFetchLeaderboards(): Promise<LeaderboardGroups> {
  await delay();
  return {
    worst: [...MOSQUES].sort((a, b) => a.ratings.overall - b.ratings.overall).slice(0, 10),
    cleanest: [...MOSQUES].sort((a, b) => b.ratings.overall - a.ratings.overall).slice(0, 10),
    mostReviewed: [...MOSQUES].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 10),
    mostSuggestions: [...MOSQUES].sort((a, b) => b.suggestionCount - a.suggestionCount).slice(0, 10),
  };
}

async function mockFetchHomeSummary(): Promise<HomeSummary> {
  const [nearby, boards] = await Promise.all([mockFetchNearbyMosques(4), mockFetchLeaderboards()]);
  return {
    nearby,
    worst: boards.worst.slice(0, 5),
    mostReviewed: boards.mostReviewed.slice(0, 5),
    cleanest: boards.cleanest.slice(0, 5),
    latestReviews: [],
    totals: {
      mosques: MOSQUES.length,
      reviews: 0,
      suggestions: SUGGESTIONS.length,
      openSuggestions: SUGGESTIONS.filter((suggestion) => suggestion.status === 'open').length,
    },
  };
}

async function mockFetchReviewableMosques(): Promise<Mosque[]> {
  await delay();
  return [...MOSQUES].sort((a, b) => a.name.localeCompare(b.name, 'tr-TR'));
}

/** Backend yapılandırılmadığında yorumu bellekte tutar; kalıcı kayıt yapılmaz. */
async function mockSubmitReview(draft: ReviewDraft): Promise<Review> {
  await delay(500);
  return {
    id: `local-${Date.now()}`,
    mosqueId: draft.mosqueId,
    authorId: CURRENT_USER.id,
    authorName: CURRENT_USER.name,
    authorRole: CURRENT_USER.role,
    ratings: draft.ratings,
    comment: draft.comment,
    photos: draft.photos,
    visitedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    helpfulCount: 0,
    status: 'pending',
  };
}

async function mockSubmitSuggestion(draft: SuggestionDraft): Promise<Suggestion> {
  await delay(450);
  return {
    id: `local-${Date.now()}`,
    mosqueId: draft.mosqueId,
    authorId: CURRENT_USER.id,
    authorName: CURRENT_USER.name,
    type: draft.type,
    title: draft.title,
    body: draft.body,
    status: 'open',
    votes: 0,
    createdAt: new Date().toISOString(),
  };
}

async function mockSubmitMosque(draft: NewMosqueDraft): Promise<{ id: string; name: string }> {
  await delay(600);
  return { id: `local-${Date.now()}`, name: draft.name };
}

/* ------------------------------------------------------------------ */
/* Supabase uygulaması                                                 */
/* ------------------------------------------------------------------ */

async function sbFetchMosques(filters: MosqueFilters = {}, limit?: number): Promise<NearbyMosque[]> {
  const { query, venueType = 'all', placeType = 'all', maxRating, sort = 'distance_asc' } = filters;
  const { data, error } = await requireSupabase().rpc('search_mosques', {
    p_lat: DEFAULT_LOCATION.lat,
    p_lng: DEFAULT_LOCATION.lng,
    p_query: query?.trim() ? query.trim() : null,
    p_venue: venueType !== 'all' ? venueType : null,
    p_place: placeType !== 'all' ? placeType : null,
    p_max_rating: typeof maxRating === 'number' ? maxRating : null,
    p_sort: sort,
    p_limit: limit ?? null,
  });
  return unwrap<NearbyMosque[]>(data, error);
}

async function sbFetchMosqueBySlug(slug: string): Promise<NearbyMosque | null> {
  const { data, error } = await requireSupabase().rpc('get_mosque_by_slug', {
    p_slug: slug,
    p_lat: DEFAULT_LOCATION.lat,
    p_lng: DEFAULT_LOCATION.lng,
  });
  const rows = unwrap<NearbyMosque[]>(data, error);
  return rows.length > 0 ? rows[0] : null;
}

async function sbFetchMosqueReviews(mosqueId: string): Promise<Review[]> {
  const { data, error } = await requireSupabase().rpc('get_mosque_reviews', { p_mosque_id: mosqueId });
  return unwrap<Review[]>(data, error);
}

async function sbFetchMosqueSuggestions(mosqueId: string): Promise<Suggestion[]> {
  const { data, error } = await requireSupabase().rpc('get_mosque_suggestions', { p_mosque_id: mosqueId });
  return unwrap<Suggestion[]>(data, error);
}

async function sbFetchMyReviews(): Promise<Review[]> {
  const { data, error } = await requireSupabase().rpc('get_my_reviews');
  return unwrap<Review[]>(data, error);
}

async function sbFetchMySuggestions(): Promise<Suggestion[]> {
  const { data, error } = await requireSupabase().rpc('get_my_suggestions');
  return unwrap<Suggestion[]>(data, error);
}

async function sbFetchLeaderboards(): Promise<LeaderboardGroups> {
  const { data, error } = await requireSupabase().rpc('get_leaderboards');
  const boards = unwrap<Partial<LeaderboardGroups>>(data, error);
  return {
    worst: boards.worst ?? [],
    cleanest: boards.cleanest ?? [],
    mostReviewed: boards.mostReviewed ?? [],
    mostSuggestions: boards.mostSuggestions ?? [],
  };
}

async function sbFetchHomeSummary(): Promise<HomeSummary> {
  const sb = requireSupabase();
  const [nearby, boards, latest, totals] = await Promise.all([
    sb.rpc('search_mosques', {
      p_lat: DEFAULT_LOCATION.lat,
      p_lng: DEFAULT_LOCATION.lng,
      p_sort: 'distance_asc',
      p_limit: 4,
    }),
    sb.rpc('get_leaderboards'),
    sb.rpc('get_latest_reviews', { p_limit: 6 }),
    sb.rpc('get_totals'),
  ]);

  const boardGroups = unwrap<Partial<LeaderboardGroups>>(boards.data, boards.error);
  return {
    nearby: unwrap<NearbyMosque[]>(nearby.data, nearby.error),
    worst: (boardGroups.worst ?? []).slice(0, 5),
    mostReviewed: (boardGroups.mostReviewed ?? []).slice(0, 5),
    cleanest: (boardGroups.cleanest ?? []).slice(0, 5),
    latestReviews: unwrap<Review[]>(latest.data, latest.error),
    totals: unwrap<HomeSummary['totals']>(totals.data, totals.error),
  };
}

async function sbFetchReviewableMosques(): Promise<Mosque[]> {
  return sbFetchMosques({ sort: 'name_asc' });
}

async function sbSubmitReview(draft: ReviewDraft): Promise<Review> {
  const { data, error } = await requireSupabase().rpc('submit_review', {
    p_mosque_id: draft.mosqueId,
    p_overall: draft.ratings.overall,
    p_cleanliness: draft.ratings.cleanliness,
    p_accessibility: draft.ratings.accessibility,
    p_comment: draft.comment,
    p_photos: draft.photos,
  });
  return unwrap<Review>(data, error);
}

async function sbSubmitSuggestion(draft: SuggestionDraft): Promise<Suggestion> {
  const { data, error } = await requireSupabase().rpc('submit_suggestion', {
    p_mosque_id: draft.mosqueId,
    p_type: draft.type,
    p_title: draft.title,
    p_body: draft.body,
  });
  return unwrap<Suggestion>(data, error);
}

async function sbSubmitMosque(draft: NewMosqueDraft): Promise<{ id: string; name: string }> {
  const { data, error } = await requireSupabase().rpc('submit_mosque', {
    p_name: draft.name,
    p_place_type: draft.placeType,
    p_venue_type: draft.venueType,
    p_city: draft.city,
    p_district: draft.district,
    p_street: draft.street,
    p_description: draft.description,
    p_directions: draft.directions,
    p_lat: draft.lat,
    p_lng: draft.lng,
    p_amenities: draft.amenities,
  });
  return unwrap<{ id: string; name: string }>(data, error);
}

/* ------------------------------------------------------------------ */
/* Genel API - Supabase varsa ona, yoksa mock'a yönlendirir            */
/* ------------------------------------------------------------------ */

export async function fetchMosques(filters: MosqueFilters = {}): Promise<NearbyMosque[]> {
  return isSupabaseConfigured ? sbFetchMosques(filters) : mockFetchMosques(filters);
}

export async function fetchNearbyMosques(limit = 6): Promise<NearbyMosque[]> {
  return isSupabaseConfigured ? sbFetchMosques({ sort: 'distance_asc' }, limit) : mockFetchNearbyMosques(limit);
}

export async function fetchMosqueBySlug(slug: string): Promise<NearbyMosque | null> {
  return isSupabaseConfigured ? sbFetchMosqueBySlug(slug) : mockFetchMosqueBySlug(slug);
}

export async function fetchMosqueReviews(mosqueId: string): Promise<Review[]> {
  return isSupabaseConfigured ? sbFetchMosqueReviews(mosqueId) : mockFetchMosqueReviews(mosqueId);
}

export async function fetchMosqueSuggestions(mosqueId: string): Promise<Suggestion[]> {
  return isSupabaseConfigured ? sbFetchMosqueSuggestions(mosqueId) : mockFetchMosqueSuggestions(mosqueId);
}

export async function fetchMyReviews(): Promise<Review[]> {
  return isSupabaseConfigured ? sbFetchMyReviews() : [];
}

export async function fetchMySuggestions(): Promise<Suggestion[]> {
  return isSupabaseConfigured ? sbFetchMySuggestions() : [];
}

export async function fetchLeaderboards(): Promise<LeaderboardGroups> {
  return isSupabaseConfigured ? sbFetchLeaderboards() : mockFetchLeaderboards();
}

export async function fetchHomeSummary(): Promise<HomeSummary> {
  return isSupabaseConfigured ? sbFetchHomeSummary() : mockFetchHomeSummary();
}

export async function fetchReviewableMosques(): Promise<Mosque[]> {
  return isSupabaseConfigured ? sbFetchReviewableMosques() : mockFetchReviewableMosques();
}

export async function submitReview(draft: ReviewDraft): Promise<Review> {
  return isSupabaseConfigured ? sbSubmitReview(draft) : mockSubmitReview(draft);
}

export async function submitSuggestion(draft: SuggestionDraft): Promise<Suggestion> {
  return isSupabaseConfigured ? sbSubmitSuggestion(draft) : mockSubmitSuggestion(draft);
}

export async function submitMosque(draft: NewMosqueDraft): Promise<{ id: string; name: string }> {
  return isSupabaseConfigured ? sbSubmitMosque(draft) : mockSubmitMosque(draft);
}

export { findMosqueById };
export { DEFAULT_LOCATION };
