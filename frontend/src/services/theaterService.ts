import { apiRequest } from './apiClient';
import type { Hall, Theater } from '../types';

export interface SaveHallMapPayload {
  rowsCount: number;
  colsCount: number;
  mapImageUrl?: string | null;
  sectors: Array<{
    id?: string;
    name: string;
    color: string;
    basePrice: number;
  }>;
  seats: Array<{
    rowLabel: string;
    seatNumber: string;
    gridX: number;
    gridY: number;
    sectorName: string;
    isAccessible: boolean;
    isAdminReserved: boolean;
  }>;
}

export const theaterService = {
  listTheaters: () => apiRequest<Theater[]>('/theaters'),

  createTheater: (payload: Omit<Theater, 'id' | 'halls'>) =>
    apiRequest<Theater>('/admin/theaters', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateTheater: (id: string, payload: Partial<Omit<Theater, 'id' | 'halls'>>) =>
    apiRequest<Theater>(`/admin/theaters/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteTheater: (id: string) =>
    apiRequest<void>(`/admin/theaters/${id}`, { method: 'DELETE' }),

  createHall: (
    theaterId: string,
    payload: {
      name: string;
      rowsCount: number;
      colsCount: number;
      mapImageUrl?: string;
      accessibilityNotes?: string;
    }
  ) =>
    apiRequest<Hall>(`/admin/theaters/${theaterId}/halls`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getHall: (hallId: string) => apiRequest<Hall>(`/halls/${hallId}`),

  saveHallMap: (hallId: string, payload: SaveHallMapPayload) =>
    apiRequest<Hall>(`/admin/halls/${hallId}/map`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  uploadHallImage: (hallId: string, imageDataUrl: string) =>
    apiRequest<{ mapImageUrl: string }>(`/admin/halls/${hallId}/image`, {
      method: 'POST',
      body: JSON.stringify({ imageDataUrl }),
    }),
};
