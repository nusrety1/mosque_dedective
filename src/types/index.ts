export type PlaceType = 'mosque' | 'masjid' | 'prayer_room';

export type VenueType =
  | 'standalone'
  | 'mall'
  | 'gas_station'
  | 'hospital'
  | 'university'
  | 'airport'
  | 'highway'
  | 'market'
  | 'park';

export type MosqueAmenity =
  | 'wudu'
  | 'womens_section'
  | 'headscarf'
  | 'skirt'
  | 'quran'
  | 'ac'
  | 'heating'
  | 'ventilation'
  | 'hot_water'
  | 'parking'
  | 'accessible'
  | 'shoe_rack'
  | 'clean_carpet'
  | 'water_cooler'
  | 'library'
  | 'cctv'
  | 'wheelchair';

export type MosqueStatus = 'open' | 'closed' | 'restricted';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface MosqueAddress {
  street: string;
  district: string;
  city: string;
}

export interface RatingBreakdown {
  overall: number;
  cleanliness: number;
  accessibility: number;
}

export interface Mosque {
  id: string;
  slug: string;
  name: string;
  placeType: PlaceType;
  venueType: VenueType;
  status: MosqueStatus;
  point: GeoPoint;
  address: MosqueAddress;
  /** Mekânın bağlı olduğu il müftülüğü (il adı). Boşsa şehre göre otomatik eşleşir. */
  muftiCity?: string | null;
  description: string;
  /** "Nerede aramalı / nasıl bulunur" tarifi. */
  directions: string;
  photos: string[];
  /** Kartlarda/vitrinde gösterilen kapak görseli. Boşsa yorum fotoğraflarından otomatik seçilir. */
  coverPhoto: string | null;
  amenities: MosqueAmenity[];
  capacity: number;
  verified: boolean;
  createdBy: string | null;
  createdAt: string;
  ratings: RatingBreakdown;
  reviewCount: number;
  suggestionCount: number;
  /** Genel puanın son 30 gündeki değişimi (+/-) */
  trend: number;
}

export interface ReviewRatings {
  overall: number;
  cleanliness: number;
  accessibility: number;
}

export interface Review {
  id: string;
  mosqueId: string;
  authorId: string | null;
  authorName: string;
  authorRole: UserRole;
  ratings: ReviewRatings;
  comment: string;
  photos: string[];
  visitedAt: string;
  createdAt: string;
  helpfulCount: number;
  status: 'published' | 'pending';
}

export type SuggestionType =
  | 'cleaning'
  | 'maintenance'
  | 'signage'
  | 'repair'
  | 'logistics'
  | 'other';

export type SuggestionStatus = 'open' | 'planned' | 'resolved';

export interface Suggestion {
  id: string;
  mosqueId: string;
  authorId: string;
  authorName: string;
  type: SuggestionType;
  title: string;
  body: string;
  status: SuggestionStatus;
  votes: number;
  createdAt: string;
}

export type UserRole = 'guest' | 'member' | 'contributor' | 'moderator' | 'admin';

export interface User {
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

export interface RankingEntry {
  mosque: Mosque;
  value: number;
  label: string;
}
