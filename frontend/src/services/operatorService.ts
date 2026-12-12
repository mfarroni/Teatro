import { apiRequest } from './apiClient';
import type { Reservation, Ticket } from '../types';

export const operatorService = {
  searchBookings: (query: string) =>
    apiRequest<Reservation[]>(`/operator/bookings?q=${encodeURIComponent(query)}`),

  confirmBoxOfficePayment: (orderCode: string) =>
    apiRequest<Reservation>(`/operator/bookings/${orderCode}/confirm-payment`, {
      method: 'POST',
    }),

  refundBoxOfficeOrder: (orderCode: string) =>
    apiRequest<Reservation>(`/operator/bookings/${orderCode}/refund`, {
      method: 'POST',
    }),

  validateTicketCheckIn: (ticketCode: string) =>
    apiRequest<{ ticket: Ticket; reservation: Reservation }>(
      `/operator/tickets/${encodeURIComponent(ticketCode)}/checkin`,
      { method: 'POST' }
    ),
};
