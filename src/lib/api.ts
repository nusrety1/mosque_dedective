import { DEFAULT_LOCATION } from '@/data/users';
import { supabase } from '@/lib/supabase';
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

export interface Page<T> {
  items: T[];
  total: number;
}

/** Haritanın görünür alanı (bounding box) ve yakınlaştırma seviyesi. */
export interface MapViewport {
  minLat: number;
  minLng: number;
  maxLat: number;
  maxLng: number;
  zoom: number;
}

/** Aynı ızgara hücresine düşen mescidlerin özeti. */
export interface MapCluster {
  type: 'cluster';
  lat: number;
  lng: number;
  count: number;
}

/** Tek başına gösterilen mescid işaretçisi. */
export interface MapMosqueMarker {
  type: 'mosque';
  mosque: NearbyMosque;
}

export type MapMarker = MapMosqueMarker | MapCluster;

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

function unwrap<T>(data: unknown, error: { message: string } | null): T {
  if (error) throw new Error(error.message);
  return data as T;
}

/* ------------------------------------------------------------------ */
/* Supabase uygulaması                                                 */
/* ------------------------------------------------------------------ */

async function sbFetchMosques(
  filters: MosqueFilters = {},
  limit?: number,
  offset = 0,
  origin: { lat: number; lng: number } = DEFAULT_LOCATION,
): Promise<NearbyMosque[]> {
  const { query, venueType = 'all', placeType = 'all', maxRating, sort = 'distance_asc' } = filters;
  const { data, error } = await supabase.rpc('search_mosques', {
    p_lat: origin.lat,
    p_lng: origin.lng,
    p_query: query?.trim() ? query.trim() : null,
    p_venue: venueType !== 'all' ? venueType : null,
    p_place: placeType !== 'all' ? placeType : null,
    p_max_rating: typeof maxRating === 'number' ? maxRating : null,
    p_sort: sort,
    p_limit: limit ?? null,
    p_offset: offset,
  });
  return unwrap<NearbyMosque[]>(data, error);
}

async function sbCountMosques(filters: MosqueFilters = {}): Promise<number> {
  const { query, venueType = 'all', placeType = 'all', maxRating } = filters;
  const { data, error } = await supabase.rpc('count_mosques', {
    p_query: query?.trim() ? query.trim() : null,
    p_venue: venueType !== 'all' ? venueType : null,
    p_place: placeType !== 'all' ? placeType : null,
    p_max_rating: typeof maxRating === 'number' ? maxRating : null,
  });
  return unwrap<number>(data, error);
}

/**
 * Görünür alandaki (bbox) mescidleri ızgara kümeleriyle getirir. Tek kayıtlı
 * hücreler tekil işaretçi, çok kayıtlı hücreler küme olarak döner.
 */
async function sbFetchMapMosques(
  viewport: MapViewport,
  filters: MosqueFilters = {},
  origin: { lat: number; lng: number } = DEFAULT_LOCATION,
): Promise<MapMarker[]> {
  const { query, venueType = 'all', placeType = 'all', maxRating } = filters;
  const { data, error } = await supabase.rpc('map_mosques', {
    p_min_lat: viewport.minLat,
    p_min_lng: viewport.minLng,
    p_max_lat: viewport.maxLat,
    p_max_lng: viewport.maxLng,
    p_lat: origin.lat,
    p_lng: origin.lng,
    p_zoom: Math.round(viewport.zoom),
    p_query: query?.trim() ? query.trim() : null,
    p_venue: venueType !== 'all' ? venueType : null,
    p_place: placeType !== 'all' ? placeType : null,
    p_max_rating: typeof maxRating === 'number' ? maxRating : null,
  });
  return unwrap<MapMarker[]>(data, error);
}

async function sbFetchMosqueBySlug(slug: string): Promise<NearbyMosque | null> {
  const { data, error } = await supabase.rpc('get_mosque_by_slug', {
    p_slug: slug,
    p_lat: DEFAULT_LOCATION.lat,
    p_lng: DEFAULT_LOCATION.lng,
  });
  const rows = unwrap<NearbyMosque[]>(data, error);
  return rows.length > 0 ? rows[0] : null;
}

async function sbFetchMosqueReviews(mosqueId: string): Promise<Review[]> {
  const { data, error } = await supabase.rpc('get_mosque_reviews', { p_mosque_id: mosqueId });
  return unwrap<Review[]>(data, error);
}

async function sbFetchMosqueSuggestions(mosqueId: string): Promise<Suggestion[]> {
  const { data, error } = await supabase.rpc('get_mosque_suggestions', { p_mosque_id: mosqueId });
  return unwrap<Suggestion[]>(data, error);
}

async function sbFetchMyReviews(): Promise<Review[]> {
  const { data, error } = await supabase.rpc('get_my_reviews');
  return unwrap<Review[]>(data, error);
}

async function sbFetchMySuggestions(): Promise<Suggestion[]> {
  const { data, error } = await supabase.rpc('get_my_suggestions');
  return unwrap<Suggestion[]>(data, error);
}

async function sbFetchLeaderboards(): Promise<LeaderboardGroups> {
  const { data, error } = await supabase.rpc('get_leaderboards');
  const boards = unwrap<Partial<LeaderboardGroups>>(data, error);
  return {
    worst: boards.worst ?? [],
    cleanest: boards.cleanest ?? [],
    mostReviewed: boards.mostReviewed ?? [],
    mostSuggestions: boards.mostSuggestions ?? [],
  };
}

async function sbFetchHomeSummary(): Promise<HomeSummary> {
  const [nearby, boards, latest, totals] = await Promise.all([
    supabase.rpc('search_mosques', {
      p_lat: DEFAULT_LOCATION.lat,
      p_lng: DEFAULT_LOCATION.lng,
      p_sort: 'distance_asc',
      p_limit: 4,
    }),
    supabase.rpc('get_leaderboards'),
    supabase.rpc('get_latest_reviews', { p_limit: 6 }),
    supabase.rpc('get_totals'),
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
  const { data, error } = await supabase.rpc('submit_review', {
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
  const { data, error } = await supabase.rpc('submit_suggestion', {
    p_mosque_id: draft.mosqueId,
    p_type: draft.type,
    p_title: draft.title,
    p_body: draft.body,
  });
  return unwrap<Suggestion>(data, error);
}

async function sbSubmitMosque(draft: NewMosqueDraft): Promise<{ id: string; name: string }> {
  const { data, error } = await supabase.rpc('submit_mosque', {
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
  const { data, error } = await supabase.rpc('admin_get_stats');
  return unwrap<AdminStats>(data, error);
}

async function sbFetchAdminUsers(): Promise<AdminUser[]> {
  const { data, error } = await supabase.rpc('admin_list_users');
  return unwrap<AdminUser[]>(data, error);
}

async function sbFetchAdminMosques(
  query = '',
  limit?: number,
  offset = 0,
): Promise<Mosque[]> {
  const { data, error } = await supabase.rpc('admin_list_mosques', {
    p_query: query.trim() || null,
    p_limit: limit ?? null,
    p_offset: offset,
  });
  return unwrap<Mosque[]>(data, error);
}

async function sbCountAdminMosques(query = ''): Promise<number> {
  const { data, error } = await supabase.rpc('admin_count_mosques', {
    p_query: query.trim() || null,
  });
  return unwrap<number>(data, error);
}

async function sbFetchAdminReviews(status = ''): Promise<AdminReview[]> {
  const { data, error } = await supabase.rpc('admin_list_reviews', {
    p_status: status || null,
  });
  return unwrap<AdminReview[]>(data, error);
}

async function sbFetchAdminSuggestions(status = ''): Promise<AdminSuggestion[]> {
  const { data, error } = await supabase.rpc('admin_list_suggestions', {
    p_status: status || null,
  });
  return unwrap<AdminSuggestion[]>(data, error);
}

async function sbUpdateAdminMosque(id: string, draft: AdminMosqueDraft): Promise<Mosque> {
  const { data, error } = await supabase.rpc('admin_update_mosque', {
    p_id: id,
    p_patch: draft,
  });
  return unwrap<Mosque>(data, error);
}

async function sbSetMosqueVerified(id: string, verified: boolean): Promise<void> {
  const { error } = await supabase.rpc('admin_set_mosque_verified', {
    p_id: id,
    p_verified: verified,
  });
  if (error) throw new Error(error.message);
}

async function sbDeleteAdminMosque(id: string): Promise<void> {
  const { error } = await supabase.rpc('admin_delete_mosque', { p_id: id });
  if (error) throw new Error(error.message);
}

async function sbSetReviewStatus(id: string, status: Review['status']): Promise<void> {
  const { error } = await supabase.rpc('admin_set_review_status', {
    p_id: id,
    p_status: status,
  });
  if (error) throw new Error(error.message);
}

async function sbDeleteAdminReview(id: string): Promise<void> {
  const { error } = await supabase.rpc('admin_delete_review', { p_id: id });
  if (error) throw new Error(error.message);
}

async function sbSetSuggestionStatus(id: string, status: SuggestionStatus): Promise<void> {
  const { error } = await supabase.rpc('admin_set_suggestion_status', {
    p_id: id,
    p_status: status,
  });
  if (error) throw new Error(error.message);
}

async function sbDeleteAdminSuggestion(id: string): Promise<void> {
  const { error } = await supabase.rpc('admin_delete_suggestion', { p_id: id });
  if (error) throw new Error(error.message);
}

async function sbSetUserRole(id: string, role: UserRole): Promise<void> {
  const { error } = await supabase.rpc('admin_set_user_role', {
    p_id: id,
    p_role: role,
  });
  if (error) throw new Error(error.message);
}

/* ------------------------------------------------------------------ */
/* Genel API                                                           */
/* ------------------------------------------------------------------ */

export async function fetchMosques(
  filters: MosqueFilters = {},
  origin?: { lat: number; lng: number },
): Promise<NearbyMosque[]> {
  return sbFetchMosques(filters, undefined, 0, origin);
}

export async function fetchMapMosques(
  viewport: MapViewport,
  filters: MosqueFilters = {},
  origin?: { lat: number; lng: number },
): Promise<MapMarker[]> {
  return sbFetchMapMosques(viewport, filters, origin);
}

export async function fetchMosquesPage(
  filters: MosqueFilters,
  page: number,
  pageSize: number,
): Promise<Page<NearbyMosque>> {
  const offset = Math.max(page - 1, 0) * pageSize;
  const [items, total] = await Promise.all([
    sbFetchMosques(filters, pageSize, offset),
    sbCountMosques(filters),
  ]);
  return { items, total };
}

export async function fetchNearbyMosques(limit = 6): Promise<NearbyMosque[]> {
  return sbFetchMosques({ sort: 'distance_asc' }, limit);
}

export async function fetchMosqueBySlug(slug: string): Promise<NearbyMosque | null> {
  return sbFetchMosqueBySlug(slug);
}

export async function fetchMosqueReviews(mosqueId: string): Promise<Review[]> {
  return sbFetchMosqueReviews(mosqueId);
}

export async function fetchMosqueSuggestions(mosqueId: string): Promise<Suggestion[]> {
  return sbFetchMosqueSuggestions(mosqueId);
}

export async function fetchMyReviews(): Promise<Review[]> {
  return sbFetchMyReviews();
}

export async function fetchMySuggestions(): Promise<Suggestion[]> {
  return sbFetchMySuggestions();
}

export async function fetchLeaderboards(): Promise<LeaderboardGroups> {
  return sbFetchLeaderboards();
}

export async function fetchHomeSummary(): Promise<HomeSummary> {
  return sbFetchHomeSummary();
}

export async function fetchReviewableMosques(): Promise<Mosque[]> {
  return sbFetchReviewableMosques();
}

export async function submitReview(draft: ReviewDraft): Promise<Review> {
  return sbSubmitReview(draft);
}

export async function submitSuggestion(draft: SuggestionDraft): Promise<Suggestion> {
  return sbSubmitSuggestion(draft);
}

export async function submitMosque(draft: NewMosqueDraft): Promise<{ id: string; name: string }> {
  return sbSubmitMosque(draft);
}

/* ------------------------------------------------------------------ */
/* Yönetim (admin) genel API                                           */
/* ------------------------------------------------------------------ */

export async function fetchAdminStats(): Promise<AdminStats> {
  return sbFetchAdminStats();
}

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  return sbFetchAdminUsers();
}

export async function fetchAdminMosques(
  query = '',
  page = 1,
  pageSize = 20,
): Promise<Page<Mosque>> {
  const offset = Math.max(page - 1, 0) * pageSize;
  const [items, total] = await Promise.all([
    sbFetchAdminMosques(query, pageSize, offset),
    sbCountAdminMosques(query),
  ]);
  return { items, total };
}

export async function fetchAdminReviews(status = ''): Promise<AdminReview[]> {
  return sbFetchAdminReviews(status);
}

export async function fetchAdminSuggestions(status = ''): Promise<AdminSuggestion[]> {
  return sbFetchAdminSuggestions(status);
}

export async function updateAdminMosque(id: string, draft: AdminMosqueDraft): Promise<void> {
  await sbUpdateAdminMosque(id, draft);
}

export async function setMosqueVerified(id: string, verified: boolean): Promise<void> {
  return sbSetMosqueVerified(id, verified);
}

export async function deleteAdminMosque(id: string): Promise<void> {
  return sbDeleteAdminMosque(id);
}

export async function setReviewStatus(id: string, status: Review['status']): Promise<void> {
  return sbSetReviewStatus(id, status);
}

export async function deleteAdminReview(id: string): Promise<void> {
  return sbDeleteAdminReview(id);
}

export async function setSuggestionStatus(id: string, status: SuggestionStatus): Promise<void> {
  return sbSetSuggestionStatus(id, status);
}

export async function deleteAdminSuggestion(id: string): Promise<void> {
  return sbDeleteAdminSuggestion(id);
}

export async function setUserRole(id: string, role: UserRole): Promise<void> {
  return sbSetUserRole(id, role);
}
