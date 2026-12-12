import React, { useState } from 'react';
import { Accessibility, Image as ImageIcon, Lock } from 'lucide-react';
import type { Hall, SeatAvailabilityItem, Sector } from '../../types';
import { useI18n } from '../../i18n';
import { Modal } from '../ui/Modal';

interface SeatMapViewerProps {
  hall: Hall;
  sectors: Array<Sector & { effectivePriceCents: number }>;
  seats: SeatAvailabilityItem[];
  selectedSeatIds: string[];
  onToggleSeat: (seat: SeatAvailabilityItem) => void;
}

export const SeatMapViewer: React.FC<SeatMapViewerProps> = ({
  hall,
  sectors,
  seats,
  selectedSeatIds,
  onToggleSeat,
}) => {
  const { t, formatPrice } = useI18n();
  const [showOverview, setShowOverview] = useState(false);

  const sectorMap = new Map(sectors.map((s) => [s.id, s]));

  // Raggruppa per gridY (righe)
  const rows = Array.from({ length: hall.rowsCount }, (_, rowIdx) =>
    seats
      .filter((s) => s.gridY === rowIdx)
      .sort((a, b) => a.gridX - b.gridX)
  );

  return (
    <div className="space-y-6">
      {hall.mapImageUrl && (
        <div className="flex items-center justify-between rounded-xl border border-ivory-200 bg-white p-3">
          <div className="flex items-center gap-3">
            <img
              src={hall.mapImageUrl}
              alt={t('seats.hallOverview')}
              className="h-14 w-20 rounded-lg border border-ivory-200 object-cover"
            />
            <div>
              <p className="text-sm font-semibold text-velvet-900">
                {t('seats.hallOverview')} — {hall.name}
              </p>
              {hall.accessibilityNotes && (
                <p className="text-xs text-slate-600">{hall.accessibilityNotes}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowOverview(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-velvet-200 bg-velvet-50 px-3 py-1.5 text-xs font-semibold text-velvet-800 hover:bg-velvet-100"
          >
            <ImageIcon className="h-4 w-4" aria-hidden="true" />
            Zoom
          </button>
        </div>
      )}

      {/* Settori & prezzi */}
      <div className="flex flex-wrap gap-2">
        {sectors.map((sector) => (
          <div
            key={sector.id}
            className="inline-flex items-center gap-2 rounded-full border border-ivory-200 bg-white px-3 py-1 text-xs font-medium shadow-sm"
          >
            <span
              className="h-3 w-3 rounded-full border border-slate-300"
              style={{ backgroundColor: sector.color }}
              aria-hidden="true"
            />
            <span className="font-semibold text-slate-800">{sector.name}</span>
            <span className="text-velvet-700 font-bold">
              {formatPrice(sector.effectivePriceCents)}
            </span>
          </div>
        ))}
      </div>

      {/* Palcoscenico */}
      <div className="rounded-2xl border border-velvet-900/15 bg-slate-950 p-4 sm:p-6 shadow-stage">
        <div
          className="mx-auto mb-6 max-w-md rounded-b-3xl border-b-4 border-gold-400 bg-gradient-to-r from-velvet-900 via-velvet-700 to-velvet-900 py-2 text-center text-xs font-bold tracking-[0.3em] text-gold-300 shadow-lg"
          aria-hidden="true"
        >
          {t('seats.stage')}
        </div>

        <div className="overflow-x-auto pb-2">
          <div
            className="mx-auto flex w-max flex-col gap-2"
            role="grid"
            aria-label={t('seats.title')}
          >
            {rows.map((rowSeats, rowIdx) => {
              if (rowSeats.length === 0) return null;
              const rowLabel = rowSeats[0]?.rowLabel || String(rowIdx + 1);
              return (
                <div key={rowIdx} className="flex items-center gap-2" role="row">
                  <span className="w-6 text-right text-xs font-bold text-gold-300">
                    {rowLabel}
                  </span>
                  <div className="flex gap-1.5">
                    {rowSeats.map((seat) => {
                      const isSelected = selectedSeatIds.includes(seat.id);
                      const sector = sectorMap.get(seat.sectorId);
                      const isUnavailable =
                        seat.status === 'SOLD' ||
                        seat.status === 'ADMIN_RESERVED' ||
                        seat.status === 'BOX_OFFICE_RESERVED' ||
                        seat.status === 'LOCKED_BY_OTHER';

                      const statusText = isSelected
                        ? t('seats.selected')
                        : seat.status === 'LOCKED_BY_OTHER'
                          ? t('seats.locked')
                          : isUnavailable
                            ? t('seats.occupied')
                            : t('seats.available');

                      const ariaLabel = `${t('ticket.seat')} ${seat.rowLabel}${seat.seatNumber}, ${
                        sector?.name || ''
                      }, ${formatPrice(seat.priceCents)}, ${statusText}${
                        seat.isAccessible ? `, ${t('seats.accessible')}` : ''
                      }`;

                      return (
                        <button
                          key={seat.id}
                          type="button"
                          disabled={isUnavailable}
                          onClick={() => onToggleSeat(seat)}
                          aria-label={ariaLabel}
                          aria-pressed={isSelected}
                          title={ariaLabel}
                          style={
                            !isSelected && !isUnavailable && sector
                              ? { borderColor: sector.color }
                              : undefined
                          }
                          className={`relative flex h-9 w-9 items-center justify-center rounded-t-lg rounded-b-sm border-2 text-[11px] font-bold transition-all ${
                            isSelected
                              ? 'scale-105 border-gold-300 bg-gold-400 text-slate-950 shadow-md'
                              : seat.status === 'LOCKED_BY_OTHER'
                                ? 'cursor-not-allowed border-amber-700/60 bg-amber-900/50 text-amber-200'
                                : isUnavailable
                                  ? 'cursor-not-allowed border-slate-700 bg-slate-800 text-slate-500'
                                  : 'bg-velvet-900/70 text-ivory-50 hover:scale-105 hover:bg-velvet-700'
                          }`}
                        >
                          {seat.status === 'LOCKED_BY_OTHER' ? (
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : seat.isAccessible ? (
                            <Accessibility className="h-4 w-4 text-sky-300" aria-hidden="true" />
                          ) : (
                            seat.seatNumber
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Legenda */}
        <div
          className="mt-6 flex flex-wrap items-center justify-center gap-4 border-t border-slate-800 pt-4 text-xs text-ivory-200"
          aria-label={t('seats.legend')}
        >
          <span className="inline-flex items-center gap-1.5">
            <span className="h-4 w-4 rounded border-2 border-velvet-600 bg-velvet-900" />
            {t('seats.available')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-4 w-4 rounded border-2 border-gold-300 bg-gold-400" />
            {t('seats.selected')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-4 w-4 rounded border-2 border-amber-700 bg-amber-900/50" />
            {t('seats.locked')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-4 w-4 rounded border-2 border-slate-700 bg-slate-800" />
            {t('seats.occupied')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Accessibility className="h-4 w-4 text-sky-300" aria-hidden="true" />
            {t('seats.accessible')}
          </span>
        </div>
      </div>

      <Modal
        open={showOverview}
        onClose={() => setShowOverview(false)}
        title={`${t('seats.hallOverview')} — ${hall.name}`}
      >
        {hall.mapImageUrl && (
          <img
            src={hall.mapImageUrl}
            alt={t('seats.hallOverview')}
            className="w-full rounded-xl border border-ivory-200 object-contain"
          />
        )}
      </Modal>
    </div>
  );
};
