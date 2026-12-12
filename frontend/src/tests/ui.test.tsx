import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { SeatMapViewer } from '../components/domain/SeatMapViewer';
import { TicketCard } from '../components/domain/TicketCard';
import { LanguageSwitcher } from '../components/ui/LanguageSwitcher';
import { useUiStore } from '../store/uiStore';
import type { Hall, Reservation, SeatAvailabilityItem, Sector, Ticket } from '../types';

describe('UI & Accessibilità WCAG 2.1', () => {
  it('permette il cambio lingua IT/EN tramite LanguageSwitcher', () => {
    useUiStore.setState({ locale: 'it' });
    render(<LanguageSwitcher />);
    const enBtn = screen.getByRole('button', { name: 'EN' });
    fireEvent.click(enBtn);
    expect(useUiStore.getState().locale).toBe('en');
    useUiStore.setState({ locale: 'it' });
  });

  it('rende la mappa posti accessibile e blocca i posti riservati admin', () => {
    const onToggle = vi.fn();
    const hall: Hall = {
      id: 'h1',
      theaterId: 't1',
      name: 'Sala Grande',
      capacity: 2,
      rowsCount: 1,
      colsCount: 2,
    };
    const sectors: Array<Sector & { effectivePriceCents: number }> = [
      { id: 's1', hallId: 'h1', name: 'Platea', color: '#be123c', basePrice: 3000, effectivePriceCents: 3000 },
    ];
    const seats: SeatAvailabilityItem[] = [
      {
        id: 'seat1',
        hallId: 'h1',
        sectorId: 's1',
        rowLabel: 'A',
        seatNumber: '1',
        gridX: 0,
        gridY: 0,
        isAccessible: true,
        isAdminReserved: false,
        status: 'AVAILABLE',
        priceCents: 3000,
      },
      {
        id: 'seat2',
        hallId: 'h1',
        sectorId: 's1',
        rowLabel: 'A',
        seatNumber: '2',
        gridX: 1,
        gridY: 0,
        isAccessible: false,
        isAdminReserved: true,
        status: 'ADMIN_RESERVED',
        priceCents: 3000,
      },
    ];

    render(
      <SeatMapViewer
        hall={hall}
        sectors={sectors}
        seats={seats}
        selectedSeatIds={[]}
        onToggleSeat={onToggle}
      />
    );

    const availBtn = screen.getByRole('button', { name: /A1/i });
    const adminReservedBtn = screen.getByRole('button', { name: /A2/i });

    expect(availBtn).toBeEnabled();
    expect(adminReservedBtn).toBeDisabled();

    fireEvent.click(availBtn);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('mostra il biglietto digitale con nominativo, posto e QR code', () => {
    const reservation: Reservation = {
      id: 'res1',
      orderCode: 'ORD-TEST1',
      performanceId: 'p1',
      namingMode: 'INDIVIDUAL',
      paymentMethod: 'STRIPE',
      status: 'CONFIRMED',
      subtotalCents: 3000,
      discountCents: 0,
      totalCents: 3000,
      createdAt: new Date().toISOString(),
    };
    const ticket: Ticket = {
      id: 'tk1',
      reservationId: 'res1',
      seatId: 'seat1',
      ticketCode: 'TKT-ABC123',
      qrPayload: '{"ticketCode":"TKT-ABC123"}',
      holderFirstName: 'Mario',
      holderLastName: 'Bianchi',
      pricePaidCents: 3000,
      isCheckedIn: false,
      seat: {
        id: 'seat1',
        hallId: 'h1',
        sectorId: 's1',
        rowLabel: 'A',
        seatNumber: '1',
        gridX: 0,
        gridY: 0,
        isAccessible: false,
        isAdminReserved: false,
        sector: { id: 's1', hallId: 'h1', name: 'Platea', color: '#be123c', basePrice: 3000 },
      },
    };

    const { container } = render(<TicketCard ticket={ticket} reservation={reservation} />);
    expect(screen.getByText(/Mario Bianchi/i)).toBeInTheDocument();
    expect(screen.getByText(/ORD-TEST1/i)).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeInTheDocument();
  });
});
