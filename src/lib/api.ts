import { MOSQUES, findMosqueById, findMosqueBySlug } from '@/data/mosques';
import { SUGGESTIONS, getSuggestionsByMosque } from '@/data/suggestions';
import { CURRENT_USER, DEFAULT_LOCATION } from '@/data/users';
import { distanceBetween } from '@/lib/format';
import { isSupabaseConfigured, requireSupabase } from '@/lib/supabase';
import type {
  Mosque,
  MosqueAmenity,
  MosqueStatus,
  PlaceType,
  Review,
  ReviewRatings,
  Suggestion,
  SuggestionStatus,
  UserRole,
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
/* Yönetim (admin) tipleri                                             */
/* ------------------------------------------------------------------ */

export interface AdminStats {
  users: number;
  mosques: number;
  verifiedMosques: number;
  reviews: number;
  pendingReviews: number;
  suggestions: number;
  openSuggestions: number;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  city: string;
  points: number;
  reviewCount: number;
  suggestionCount: number;
  joinedAt: string;
}

export interface AdminMosqueDraft {
  name: string;
  placeType: PlaceType;
  venueType: VenueType;
  status: MosqueStatus;
  city: string;
  district: string;
  street: string;
  description: string;
  directions: string;
  amenities: MosqueAmenity[];
  photos: string[];
  capacity: number;
  verified: boolean;
  lat: number;
  lng: number;
}

export interface AdminReview extends Review {
  mosqueName: string;
}

export interface AdminSuggestion extends Suggestion {
  mosqueName: string;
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

/* --- Yönetim (mock/demo) --- */

async function mockFetchAdminStats(): Promise<AdminStats> {
  await delay();
  return {
    users: 1,
    mosques: MOSQUES.length,
    verifiedMosques: MOSQUES.filter((mosque) => mosque.verified).length,
    reviews: 0,
    pendingReviews: 0,
    suggestions: SUGGESTIONS.length,
    openSuggestions: SUGGESTIONS.filter((suggestion) => suggestion.status === 'open').length,
  };
}

async function mockFetchAdminUsers(): Promise<AdminUser[]> {
  await delay();
  return [
    {
      id: CURRENT_USER.id,
      name: CURRENT_USER.name,
      email: CURRENT_USER.email,
      role: CURRENT_USER.role,
      city: CURRENT_USER.city,
      points: CURRENT_USER.points,
      reviewCount: CURRENT_USER.reviewCount,
      suggestionCount: CURRENT_USER.suggestionCount,
      joinedAt: CURRENT_USER.joinedAt,
    },
  ];
}

async function mockFetchAdminMosques(query = ''): Promise<Mosque[]> {
  await delay();
  const normalized = query.trim().toLocaleLowerCase('tr-TR');
  if (!normalized) return [...MOSQUES];
  return MOSQUES.filter((mosque) =>
    `${mosque.name} ${mosque.address.district} ${mosque.address.city}`
      .toLocaleLowerCase('tr-TR')
      .includes(normalized),
  );
}

async function mockFetchAdminReviews(_status = ''): Promise<AdminReview[]> {
  await delay();
  return [];
}

async function mockFetchAdminSuggestions(status = ''): Promise<AdminSuggestion[]> {
  await delay();
  return SUGGESTIONS.filter((suggestion) => !status || suggestion.status === status).map((suggestion) => ({
    ...suggestion,
    mosqueName: findMosqueById(suggestion.mosqueId)?.name ?? '',
  }));
}

/** Demo modunda yönetim işlemleri kalıcı değildir; yalnızca arayüz akışını çalıştırır. */
async function mockAdminMutation(): Promise<void> {
  await delay(350);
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

/* --- Yönetim (Supabase) --- */

async function sbFetchAdminStats(): Promise<AdminStats> {
  const { data, error } = await requireSupabase().rpc('admin_get_stats');
  return unwrap<AdminStats>(data, error);
}

async function sbFetchAdminUsers(): Promise<AdminUser[]> {
  const { data, error } = await requireSupabase().rpc('admin_list_users');
  return unwrap<AdminUser[]>(data, error);
}

async function sbFetchAdminMosques(query = ''): Promise<Mosque[]> {
  const { data, error } = await requireSupabase().rpc('admin_list_mosques', {
    p_query: query.trim() || null,
  });
  return unwrap<Mosque[]>(data, error);
}

async function sbFetchAdminReviews(status = ''): Promise<AdminReview[]> {
  const { data, error } = await requireSupabase().rpc('admin_list_reviews', {
    p_status: status || null,
  });
  return unwrap<AdminReview[]>(data, error);
}

async function sbFetchAdminSuggestions(status = ''): Promise<AdminSuggestion[]> {
  const { data, error } = await requireSupabase().rpc('admin_list_suggestions', {
    p_status: status || null,
  });
  return unwrap<AdminSuggestion[]>(data, error);
}

async function sbUpdateAdminMosque(id: string, draft: AdminMosqueDraft): Promise<Mosque> {
  const { data, error } = await requireSupabase().rpc('admin_update_mosque', {
    p_id: id,
    p_patch: draft,
  });
  return unwrap<Mosque>(data, error);
}

async function sbSetMosqueVerified(id: string, verified: boolean): Promise<void> {
  const { error } = await requireSupabase().rpc('admin_set_mosque_verified', {
    p_id: id,
    p_verified: verified,
  });
  if (error) throw new Error(error.message);
}

async function sbDeleteAdminMosque(id: string): Promise<void> {
  const { error } = await requireSupabase().rpc('admin_delete_mosque', { p_id: id });
  if (error) throw new Error(error.message);
}

async function sbSetReviewStatus(id: string, status: Review['status']): Promise<void> {
  const { error } = await requireSupabase().rpc('admin_set_review_status', {
    p_id: id,
    p_status: status,
  });
  if (error) throw new Error(error.message);
}

async function sbDeleteAdminReview(id: string): Promise<void> {
  const { error } = await requireSupabase().rpc('admin_delete_review', { p_id: id });
  if (error) throw new Error(error.message);
}

async function sbSetSuggestionStatus(id: string, status: SuggestionStatus): Promise<void> {
  const { error } = await requireSupabase().rpc('admin_set_suggestion_status', {
    p_id: id,
    p_status: status,
  });
  if (error) throw new Error(error.message);
}

async function sbDeleteAdminSuggestion(id: string): Promise<void> {
  const { error } = await requireSupabase().rpc('admin_delete_suggestion', { p_id: id });
  if (error) throw new Error(error.message);
}

async function sbSetUserRole(id: string, role: UserRole): Promise<void> {
  const { error } = await requireSupabase().rpc('admin_set_user_role', {
    p_id: id,
    p_role: role,
  });
  if (error) throw new Error(error.message);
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

/* ------------------------------------------------------------------ */
/* Yönetim (admin) genel API                                           */
/* ------------------------------------------------------------------ */

export async function fetchAdminStats(): Promise<AdminStats> {
  return isSupabaseConfigured ? sbFetchAdminStats() : mockFetchAdminStats();
}

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  return isSupabaseConfigured ? sbFetchAdminUsers() : mockFetchAdminUsers();
}

export async function fetchAdminMosques(query = ''): Promise<Mosque[]> {
  return isSupabaseConfigured ? sbFetchAdminMosques(query) : mockFetchAdminMosques(query);
}

export async function fetchAdminReviews(status = ''): Promise<AdminReview[]> {
  return isSupabaseConfigured ? sbFetchAdminReviews(status) : mockFetchAdminReviews(status);
}

export async function fetchAdminSuggestions(status = ''): Promise<AdminSuggestion[]> {
  return isSupabaseConfigured ? sbFetchAdminSuggestions(status) : mockFetchAdminSuggestions(status);
}

export async function updateAdminMosque(id: string, draft: AdminMosqueDraft): Promise<void> {
  if (isSupabaseConfigured) return sbUpdateAdminMosque(id, draft).then(() => undefined);
  await mockAdminMutation();
}

export async function setMosqueVerified(id: string, verified: boolean): Promise<void> {
  return isSupabaseConfigured ? sbSetMosqueVerified(id, verified) : mockAdminMutation();
}

export async function deleteAdminMosque(id: string): Promise<void> {
  return isSupabaseConfigured ? sbDeleteAdminMosque(id) : mockAdminMutation();
}

export async function setReviewStatus(id: string, status: Review['status']): Promise<void> {
  return isSupabaseConfigured ? sbSetReviewStatus(id, status) : mockAdminMutation();
}

export async function deleteAdminReview(id: string): Promise<void> {
  return isSupabaseConfigured ? sbDeleteAdminReview(id) : mockAdminMutation();
}

export async function setSuggestionStatus(id: string, status: SuggestionStatus): Promise<void> {
  return isSupabaseConfigured ? sbSetSuggestionStatus(id, status) : mockAdminMutation();
}

export async function deleteAdminSuggestion(id: string): Promise<void> {
  return isSupabaseConfigured ? sbDeleteAdminSuggestion(id) : mockAdminMutation();
}

export async function setUserRole(id: string, role: UserRole): Promise<void> {
  return isSupabaseConfigured ? sbSetUserRole(id, role) : mockAdminMutation();
}

export { findMosqueById };
export { DEFAULT_LOCATION };
