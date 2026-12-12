import { apiRequest } from './apiClient';
import type { NotificationItem } from '../types';

export const notificationService = {
  listMine: () => apiRequest<NotificationItem[]>('/notifications'),
  markAsRead: (id: string) =>
    apiRequest<NotificationItem>(`/notifications/${id}/read`, { method: 'PATCH' }),
};
