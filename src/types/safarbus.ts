export type LanguageCode = "en" | "as";

export interface HubStop {
  id: string;
  name: string;
  region: string;
  type: "Hub" | "Stop";
  popular: boolean;
}

export type SeatStatus =
  | "available"
  | "booked"
  | "female"
  | "locked"
  | "reserved"
  | "unavailable";
export type SeatKind = "seater" | "sleeper";
export type DeckType = "lower" | "upper";

export interface BusSeat {
  id: string;
  label: string;
  row: number;
  col: number;
  deck: DeckType;
  kind: SeatKind;
  price: number;
  status: SeatStatus;
}

export interface BusReview {
  id: string;
  author: string;
  rating: number;
  date: string;
  comment: string;
}

export interface CancellationTier {
  window: string;
  refundText: string;
  tone: "green" | "orange" | "red";
}

export interface BusService {
  id: string;
  operatorName: string;
  busName?: string;
  isDemo?: boolean;
  asset3dId?: string;
  registrationNumber: string;
  coachType: string;
  isAC: boolean;
  isNight: boolean;
  hasDoubleDeck: boolean;
  layoutLabel: string;
  from: string;
  to: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  durationMinutes: number;
  nextDayOffset: number;
  basePrice: number;
  convenienceFeePerSeat: number;
  totalSeats: number;
  seatsLeft: number;
  availableDates: string[];
  amenities: string[];
  photos: string[];
  boardingPointNote: string;
  droppingPointNote: string;
  ratingAverage: number;
  reviewCount: number;
  reviews: BusReview[];
  cancellationPolicy: CancellationTier[];
  seats: BusSeat[];
}

export interface RecentSearch {
  id: string;
  from: string;
  to: string;
  date: string;
  passengers: number;
  searchedAt: string;
}

export interface PromoOffer {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  code: string;
  discountLabel: string;
  image: string;
}

export interface SavedPassenger {
  id: string;
  name: string;
  age: number;
  gender: "Male" | "Female" | "Other";
  phone?: string;
}

export interface UserProfile {
  fullName: string;
  phone: string;
  phoneVerified: boolean;
  role: string;
  email: string;
  avatarInitials: string;
}

export interface UserPreferences {
  language: LanguageCode;
  smsUpdates: boolean;
  emailUpdates: boolean;
  seatPreference: "any" | "window" | "aisle";
}

export interface BookingPassenger {
  name: string;
  age: number;
  gender: "Male" | "Female" | "Other";
  seatLabel: string;
  phone?: string;
}

export type BookingStatus = "confirmed" | "completed" | "cancelled";

export interface BookingRecord {
  id: string;
  busId: string;
  operatorName: string;
  coachBadge: string;
  registrationNumber: string;
  from: string;
  to: string;
  departureTime: string;
  arrivalTime: string;
  nextDayOffset: number;
  duration: string;
  journeyDate: string;
  passengers: BookingPassenger[];
  contactName: string;
  contactPhone: string;
  contactEmail?: string;
  baseFare: number;
  convenienceFee: number;
  discount: number;
  gst: number;
  totalFare: number;
  status: BookingStatus;
  createdAt: string;
  paymentMethod: string;
}

export interface CouponItem {
  id: string;
  code: string;
  title: string;
  partner: string;
  description: string;
  discountType: "percent" | "flat";
  discountValue: number;
  maxDiscount?: number;
  minFare: number;
  validUntil: string;
  qrLabel: string;
}

export interface BackendOperationResult<T> {
  ok: boolean;
  status: "success" | "backend_not_connected" | "error";
  data: T;
  message?: string;
}
