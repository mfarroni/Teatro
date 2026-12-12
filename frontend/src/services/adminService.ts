import { apiRequest } from './apiClient';
import type {
  DevEmailLog,
  PromoCode,
  RevenueReport,
  SubscriptionPlan,
  User,
  UserRole,
  Voucher,
} from '../types';

export const adminService = {
  listUsers: () => apiRequest<User[]>('/admin/users'),

  updateUserRole: (userId: string, role: UserRole) =>
    apiRequest<User>(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  listPromos: () => apiRequest<PromoCode[]>('/admin/promos'),
  createPromo: (payload: {
    code: string;
    discountType: 'PERCENTAGE' | 'FIXED';
    discountValue: number;
    maxUses: number;
    validUntil?: string;
  }) =>
    apiRequest<PromoCode>('/admin/promos', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listVouchers: () => apiRequest<Voucher[]>('/admin/vouchers'),
  createVoucher: (payload: {
    code: string;
    initialAmountCents: number;
    validUntil?: string;
  }) =>
    apiRequest<Voucher>('/admin/vouchers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createSubscriptionPlan: (payload: {
    name: string;
    description: string;
    totalEntries: number;
    priceCents: number;
  }) =>
    apiRequest<SubscriptionPlan>('/admin/subscription-plans', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getRevenueReport: (filters?: {
    theaterId?: string;
    showId?: string;
    from?: string;
    to?: string;
  }) => {
    const params = new URLSearchParams();
    if (filters?.theaterId) params.set('theaterId', filters.theaterId);
    if (filters?.showId) params.set('showId', filters.showId);
    if (filters?.from) params.set('from', filters.from);
    if (filters?.to) params.set('to', filters.to);
    const qs = params.toString();
    return apiRequest<RevenueReport>(`/admin/reports/revenue${qs ? `?${qs}` : ''}`);
  },

  exportRevenueCsv: (filters?: { theaterId?: string; showId?: string }) => {
    const params = new URLSearchParams();
    if (filters?.theaterId) params.set('theaterId', filters.theaterId);
    if (filters?.showId) params.set('showId', filters.showId);
    const qs = params.toString();
    return apiRequest<string>(`/admin/reports/revenue/export${qs ? `?${qs}` : ''}`);
  },

  listDevEmails: () => apiRequest<DevEmailLog[]>('/admin/dev-emails'),
};
