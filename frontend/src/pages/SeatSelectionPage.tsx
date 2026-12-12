import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Clock, ArrowRight, Trash2 } from 'lucide-react';
import { showService } from '../services/showService';
import { useSeatSelection } from '../hooks/useSeatSelection';
import { useCartStore } from '../store/cartStore';
import { useCountdown } from '../hooks/useCountdown';
import { useUiStore } from '../store/uiStore';
import { useI18n } from '../i18n';
import { SeatMapViewer } from '../components/domain/SeatMapViewer';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export const SeatSelectionPage: React.FC = () => {
  const { performanceId } = useParams<{ performanceId: string }>();
  const navigate = useNavigate();
  const { locale, t, formatPrice, formatDateTime } = useI18n();
  const addToast = useUiStore((s) => s.addToast);
  const cart = useCartStore();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['performance-seats', performanceId],
    queryFn: () => showService.getPerformanceSeats(performanceId!),
    enabled: Boolean(performanceId),
    refetchInterval: 15000,
  });

  const {
    selectedSeats,
    subtotalCents,
    locking,
    toggleSeat,
    lockAndProceed,
    clearSelection,
  } = useSeatSelection(performanceId || '');

  const activeExpiresAt =
    cart.performanceId === performanceId ? cart.expiresAt : null;
  const { formatted, isExpired } = useCountdown(activeExpiresAt);

  if (isLoading) return <LoadingSpinner />;
  if (!data) return <p className="text-center text-slate-600">{t('common.error')}</p>;

  const show = data.performance.show;
  const showTitle = show
    ? locale === 'it'
      ? show.titleIt
      : show.titleEn
    : 'Spettacolo';

  const handleContinue = async () => {
    try {
      await lockAndProceed();
      addToast('success', 'Posti bloccati per 15 minuti');
      navigate('/checkout');
    } catch (err) {
      addToast('error', (err as Error).message);
      refetch();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-velvet-700">
            {data.theater.name} · {data.hall.name}
          </p>
          <h1 className="font-display text-3xl font-bold text-velvet-950">{showTitle}</h1>
          <p className="text-sm text-slate-600">{formatDateTime(data.performance.startsAt)}</p>
        </div>

        {activeExpiresAt && !isExpired && (
          <div
            className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-900"
            role="status"
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            <span>
              {t('seats.timerLabel')}: {formatted}
            </span>
          </div>
        )}
      </div>

      {isExpired && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
          {t('seats.timerExpired')}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <SeatMapViewer
          hall={data.hall}
          sectors={data.sectors}
          seats={data.seats}
          selectedSeatIds={selectedSeats.map((s) => s.id)}
          onToggleSeat={toggleSeat}
        />

        <Card className="h-fit space-y-4 p-5 sticky top-24">
          <h2 className="font-display text-xl font-bold text-velvet-900">
            {t('seats.selectedList')}
          </h2>

          {selectedSeats.length === 0 ? (
            <p className="text-sm text-slate-500">{t('seats.noneSelected')}</p>
          ) : (
            <ul className="divide-y divide-ivory-200 text-sm">
              {selectedSeats.map((seat) => (
                <li key={seat.id} className="flex items-center justify-between py-2">
                  <span>
                    <strong>
                      {seat.rowLabel}
                      {seat.seatNumber}
                    </strong>{' '}
                    <span className="text-xs text-slate-500">
                      ({seat.sector?.name || ''})
                    </span>
                  </span>
                  <span className="font-semibold text-velvet-800">
                    {formatPrice(seat.priceCents)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center justify-between border-t border-ivory-200 pt-3 text-base font-bold text-velvet-950">
            <span>{t('seats.subtotal')}</span>
            <span>{formatPrice(subtotalCents)}</span>
          </div>

          <div className="space-y-2">
            <Button
              type="button"
              className="w-full"
              size="lg"
              disabled={selectedSeats.length === 0}
              isLoading={locking}
              onClick={handleContinue}
            >
              {t('seats.lockAndContinue')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>

            {selectedSeats.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={clearSelection}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t('seats.releaseLocks')}
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
