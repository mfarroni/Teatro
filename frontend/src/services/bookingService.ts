import { apiRequest } from './apiClient';
import type {
  PaymentMethod,
  PromoValidationResult,
  Reservation,
  SeatLockResponse,
  SubscriptionPlan,
  TicketNamingMode,
  UserSubscription,
} from '../types';

export interface CreateReservationPayload {
  performanceId: string;
  lockSessionId: string;
  seatIds: string[];
  namingMode: TicketNamingMode;
  paymentMethod: PaymentMethod;
  guestInfo?: {
    email: string;
    firstName: string;
    lastName: string;
  };
  groupLeaderName?: {
    firstName: string;
    lastName: string;
  };
  seatHolders?: Array<{
    seatId: string;
    firstName: string;
    lastName: string;
  }>;
  promoCode?: string;
}

export const bookingService = {
  lockSeats: (performanceId: string, seatIds: string[], lockSessionId?: string | null) =>
    apiRequest<SeatLockResponse>(`/performances/${performanceId}/lock`, {
      method: 'POST',
      body: JSON.stringify({ seatIds, lockSessionId: lockSessionId || undefined }),
    }),

  releaseLocks: (performanceId: string, lockSessionId: string) =>
    apiRequest<{ released: number }>(`/performances/${performanceId}/lock/${lockSessionId}`, {
      method: 'DELETE',
    }),

  validateDiscount: (performanceId: string, seatIds: string[], code: string) =>
    apiRequest<PromoValidationResult>('/bookings/validate-code', {
      method: 'POST',
      body: JSON.stringify({ performanceId, seatIds, code }),
    }),

  createReservation: (payload: CreateReservationPayload) =>
    apiRequest<{
      reservation: Reservation;
      stripeClientSecret?: string;
      simulatedPaymentToken?: string;
    }>('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  confirmStripePayment: (orderCode: string, paymentIntentId: string, guestToken?: string) =>
    apiRequest<Reservation>(`/bookings/${orderCode}/confirm-stripe`, {
      method: 'POST',
      body: JSON.stringify({ paymentIntentId, guestToken }),
    }),

  getMyBookings: () => apiRequest<Reservation[]>('/bookings/my'),

  getOrderByCode: (orderCode: string, guestToken?: string) =>
    apiRequest<Reservation>(
      `/bookings/order/${orderCode}${guestToken ? `?token=${encodeURIComponent(guestToken)}` : ''}`
    ),

  requestRefund: (orderCode: string, guestToken?: string) =>
    apiRequest<Reservation>(`/bookings/${orderCode}/refund`, {
      method: 'POST',
      body: JSON.stringify({ guestToken }),
    }),

  listSubscriptionPlans: () => apiRequest<SubscriptionPlan[]>('/subscriptions/plans'),

  getMySubscriptions: () => apiRequest<UserSubscription[]>('/subscriptions/my'),

  purchaseSubscription: (planId: string) =>
    apiRequest<UserSubscription>('/subscriptions/purchase', {
      method: 'POST',
      body: JSON.stringify({ planId }),
    }),
};
