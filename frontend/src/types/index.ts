export type UserRole = 'SPECTATOR' | 'OPERATOR' | 'ADMIN';

export type PaymentMethod = 'STRIPE' | 'BOX_OFFICE';

export type ReservationStatus =
  | 'PENDING_PAYMENT'
  | 'AWAITING_BOX_OFFICE'
  | 'CONFIRMED'
  | 'CANCELLED'
  | 'REFUNDED';

export type TicketNamingMode = 'INDIVIDUAL' | 'GROUP_LEADER';

export type SeatVisualStatus =
  | 'AVAILABLE'
  | 'SELECTED'
  | 'LOCKED_BY_OTHER'
  | 'SOLD'
  | 'ADMIN_RESERVED'
  | 'BOX_OFFICE_RESERVED';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  authProvider: 'LOCAL' | 'GOOGLE';
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface Theater {
  id: string;
  name: string;
  city: string;
  address: string;
  description?: string | null;
  phone?: string | null;
  email?: string | null;
  halls?: Hall[];
}

export interface Sector {
  id: string;
  hallId: string;
  name: string;
  color: string;
  basePrice: number; // in cents
}

export interface Seat {
  id: string;
  hallId: string;
  sectorId: string;
  rowLabel: string;
  seatNumber: string;
  gridX: number;
  gridY: number;
  isAccessible: boolean;
  isAdminReserved: boolean;
  sector?: Sector;
}

export interface Hall {
  id: string;
  theaterId: string;
  name: string;
  capacity: number;
  rowsCount: number;
  colsCount: number;
  mapImageUrl?: string | null;
  accessibilityNotes?: string | null;
  sectors?: Sector[];
  seats?: Seat[];
  theater?: Theater;
}

export interface Show {
  id: string;
  titleIt: string;
  titleEn: string;
  descriptionIt: string;
  descriptionEn: string;
  genre: string;
  durationMinutes: number;
  director?: string | null;
  castInfo?: string | null;
  posterUrl?: string | null;
  performances?: Performance[];
}

export interface PerformanceSectorPrice {
  id: string;
  performanceId: string;
  sectorId: string;
  priceCents: number;
  sector?: Sector;
}

export interface Performance {
  id: string;
  showId: string;
  hallId: string;
  startsAt: string;
  isActive: boolean;
  show?: Show;
  hall?: Hall & { theater?: Theater };
  sectorPrices?: PerformanceSectorPrice[];
}

export interface SeatAvailabilityItem extends Seat {
  status: SeatVisualStatus;
  priceCents: number;
  lockedUntil?: string | null;
  lockedBySession?: string | null;
}

export interface PerformanceSeatsResponse {
  performance: Performance;
  hall: Hall;
  theater: Theater;
  sectors: Array<Sector & { effectivePriceCents: number }>;
  seats: SeatAvailabilityItem[];
}

export interface SeatLockResponse {
  lockSessionId: string;
  expiresAt: string;
  seatIds: string[];
  subtotalCents: number;
}

export interface PromoValidationResult {
  valid: boolean;
  type: 'PROMO_CODE' | 'VOUCHER' | 'SUBSCRIPTION';
  code: string;
  discountCents: number;
  finalTotalCents: number;
  message?: string;
}

export interface Ticket {
  id: string;
  reservationId: string;
  seatId: string;
  ticketCode: string;
  qrPayload: string;
  holderFirstName: string;
  holderLastName: string;
  pricePaidCents: number;
  isCheckedIn: boolean;
  checkedInAt?: string | null;
  seat?: Seat & { sector?: Sector };
}

export interface Reservation {
  id: string;
  orderCode: string;
  performanceId: string;
  userId?: string | null;
  guestEmail?: string | null;
  guestFirstName?: string | null;
  guestLastName?: string | null;
  guestAccessToken?: string | null;
  namingMode: TicketNamingMode;
  paymentMethod: PaymentMethod;
  status: ReservationStatus;
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  promoCodeUsed?: string | null;
  voucherCodeUsed?: string | null;
  subscriptionIdUsed?: string | null;
  stripePaymentIntentId?: string | null;
  purchasedAt?: string | null;
  refundedAt?: string | null;
  refundChannel?: PaymentMethod | null;
  createdAt: string;
  performance?: Performance;
  tickets?: Ticket[];
}

export interface PromoCode {
  id: string;
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  maxUses: number;
  usedCount: number;
  validUntil?: string | null;
  isActive: boolean;
}

export interface Voucher {
  id: string;
  code: string;
  initialAmountCents: number;
  remainingAmountCents: number;
  validUntil?: string | null;
  isActive: boolean;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  totalEntries: number;
  priceCents: number;
  isActive: boolean;
}

export interface UserSubscription {
  id: string;
  code: string;
  userId: string;
  planId: string;
  remainingEntries: number;
  totalEntries: number;
  expiresAt: string;
  plan?: SubscriptionPlan;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export interface DevEmailLog {
  id: string;
  to: string;
  subject: string;
  body: string;
  createdAt: string;
}

export interface RevenueReport {
  summary: {
    totalRevenueCents: number;
    stripeRevenueCents: number;
    boxOfficeRevenueCents: number;
    refundedCents: number;
    totalTicketsSold: number;
    totalReservations: number;
    pendingBoxOfficeCount: number;
  };
  byShow: Array<{
    showId: string;
    titleIt: string;
    titleEn: string;
    ticketsSold: number;
    revenueCents: number;
  }>;
  byTheater: Array<{
    theaterId: string;
    theaterName: string;
    ticketsSold: number;
    revenueCents: number;
  }>;
}
