import { useState } from 'react';
import { bookingService } from '../services/bookingService';
import { useCartStore } from '../store/cartStore';
import type { SeatAvailabilityItem } from '../types';

export function useSeatSelection(performanceId: string) {
  const cart = useCartStore();
  const [localSelected, setLocalSelected] = useState<SeatAvailabilityItem[]>(() =>
    cart.performanceId === performanceId ? cart.selectedSeats : []
  );
  const [locking, setLocking] = useState(false);

  const toggleSeat = (seat: SeatAvailabilityItem) => {
    if (seat.status !== 'AVAILABLE' && seat.status !== 'SELECTED') {
      return;
    }
    setLocalSelected((prev) => {
      const exists = prev.some((s) => s.id === seat.id);
      if (exists) {
        return prev.filter((s) => s.id !== seat.id);
      }
      return [...prev, seat];
    });
  };

  const lockAndProceed = async () => {
    if (localSelected.length === 0) {
      throw new Error('Seleziona almeno un posto');
    }
    setLocking(true);
    try {
      const res = await bookingService.lockSeats(
        performanceId,
        localSelected.map((s) => s.id),
        cart.performanceId === performanceId ? cart.lockSessionId : null
      );
      cart.setSelection(performanceId, localSelected, res.lockSessionId, res.expiresAt);
      return res;
    } finally {
      setLocking(false);
    }
  };

  const clearSelection = async () => {
    if (cart.performanceId === performanceId && cart.lockSessionId) {
      try {
        await bookingService.releaseLocks(performanceId, cart.lockSessionId);
      } catch {
        // ignore if already expired
      }
    }
    setLocalSelected([]);
    cart.clearCart();
  };

  const subtotalCents = localSelected.reduce((acc, s) => acc + s.priceCents, 0);

  return {
    selectedSeats: localSelected,
    subtotalCents,
    locking,
    toggleSeat,
    lockAndProceed,
    clearSelection,
  };
}
