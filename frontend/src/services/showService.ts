import { apiRequest } from './apiClient';
import type { Performance, PerformanceSeatsResponse, Show } from '../types';

export interface ShowFilterParams {
  search?: string;
  theaterId?: string;
  city?: string;
  genre?: string;
  dateFrom?: string;
  dateTo?: string;
  accessibleOnly?: boolean;
}

export const showService = {
  listShows: (filters: ShowFilterParams = {}) => {
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.theaterId) params.set('theaterId', filters.theaterId);
    if (filters.city) params.set('city', filters.city);
    if (filters.genre) params.set('genre', filters.genre);
    if (filters.dateFrom) params.set('dateFrom', filters.dateFrom);
    if (filters.dateTo) params.set('dateTo', filters.dateTo);
    if (filters.accessibleOnly) params.set('accessibleOnly', 'true');
    const qs = params.toString();
    return apiRequest<Show[]>(`/shows${qs ? `?${qs}` : ''}`);
  },

  getShow: (id: string) => apiRequest<Show>(`/shows/${id}`),

  getPerformanceSeats: (performanceId: string) =>
    apiRequest<PerformanceSeatsResponse>(`/performances/${performanceId}/seats`),

  createShow: (payload: Omit<Show, 'id' | 'performances'>) =>
    apiRequest<Show>('/admin/shows', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateShow: (id: string, payload: Partial<Omit<Show, 'id' | 'performances'>>) =>
    apiRequest<Show>(`/admin/shows/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteShow: (id: string) =>
    apiRequest<void>(`/admin/shows/${id}`, { method: 'DELETE' }),

  createPerformance: (payload: {
    showId: string;
    hallId: string;
    startsAt: string;
    sectorPrices: Array<{ sectorId: string; priceCents: number }>;
  }) =>
    apiRequest<Performance>('/admin/performances', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  togglePerformanceReservedSeat: (
    performanceId: string,
    seatId: string,
    reserved: boolean
  ) =>
    apiRequest<{ ok: boolean }>(`/admin/performances/${performanceId}/reserved-seats`, {
      method: 'PUT',
      body: JSON.stringify({ seatId, reserved }),
    }),
};
