import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SeatAvailabilityItem } from '../types';

interface CartState {
  performanceId: string | null;
  lockSessionId: string | null;
  expiresAt: string | null;
  selectedSeats: SeatAvailabilityItem[];
  setSelection: (
    performanceId: string,
    seats: SeatAvailabilityItem[],
    lockSessionId: string | null,
    expiresAt: string | null
  ) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      performanceId: null,
      lockSessionId: null,
      expiresAt: null,
      selectedSeats: [],
      setSelection: (performanceId, selectedSeats, lockSessionId, expiresAt) =>
        set({ performanceId, selectedSeats, lockSessionId, expiresAt }),
      clearCart: () =>
        set({
          performanceId: null,
          lockSessionId: null,
          expiresAt: null,
          selectedSeats: [],
        }),
    }),
    {
      name: 'teatro-cart-storage',
    }
  )
);
