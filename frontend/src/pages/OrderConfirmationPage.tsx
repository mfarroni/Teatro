import React from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Printer, CheckCircle2, Clock } from 'lucide-react';
import { bookingService } from '../services/bookingService';
import { useI18n } from '../i18n';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { TicketCard } from '../components/domain/TicketCard';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export const OrderConfirmationPage: React.FC = () => {
  const { orderCode } = useParams<{ orderCode: string }>();
  const [searchParams] = useSearchParams();
  const guestToken = searchParams.get('token') || undefined;
  const { t, formatPrice } = useI18n();

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', orderCode, guestToken],
    queryFn: () => bookingService.getOrderByCode(orderCode!, guestToken),
    enabled: Boolean(orderCode),
  });

  if (isLoading) return <LoadingSpinner />;
  if (!order) return <p className="text-center text-slate-600">{t('common.error')}</p>;

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            {order.status === 'CONFIRMED' ? (
              <CheckCircle2 className="mt-1 h-8 w-8 text-emerald-600" aria-hidden="true" />
            ) : (
              <Clock className="mt-1 h-8 w-8 text-amber-600" aria-hidden="true" />
            )}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {t('ticket.orderCode')}: {order.orderCode}
              </p>
              <h1 className="font-display text-2xl font-bold text-velvet-950">
                {order.status === 'CONFIRMED'
                  ? 'Prenotazione confermata — Ecco i tuoi biglietti'
                  : order.status === 'AWAITING_BOX_OFFICE'
                    ? 'Posti riservati — Pagamento al Botteghino'
                    : `Stato ordine: ${order.status}`}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Totale: <strong>{formatPrice(order.totalCents)}</strong> · Metodo:{' '}
                <strong>{order.paymentMethod}</strong>
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            className="no-print"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            {t('ticket.print')}
          </Button>
        </div>
      </Card>

      <div className="space-y-4">
        {(order.tickets || []).map((ticket) => (
          <TicketCard key={ticket.id} ticket={ticket} reservation={order} />
        ))}
      </div>
    </div>
  );
};
