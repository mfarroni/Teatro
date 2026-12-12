import React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, RotateCcw, Ticket as TicketIcon, Sparkles } from 'lucide-react';
import { bookingService } from '../services/bookingService';
import { notificationService } from '../services/notificationService';
import { useUiStore } from '../store/uiStore';
import { useI18n } from '../i18n';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';

export const MyBookingsPage: React.FC = () => {
  const { locale, t, formatPrice, formatDateTime } = useI18n();
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const bookingsQuery = useQuery({
    queryKey: ['my-bookings'],
    queryFn: bookingService.getMyBookings,
  });

  const subsQuery = useQuery({
    queryKey: ['my-subscriptions'],
    queryFn: bookingService.getMySubscriptions,
  });

  const plansQuery = useQuery({
    queryKey: ['subscription-plans'],
    queryFn: bookingService.listSubscriptionPlans,
  });

  const notificationsQuery = useQuery({
    queryKey: ['my-notifications'],
    queryFn: notificationService.listMine,
  });

  const refundMutation = useMutation({
    mutationFn: (orderCode: string) => bookingService.requestRefund(orderCode),
    onSuccess: (res) => {
      addToast('success', `Rimborso completato su canale ${res.refundChannel}`);
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['my-notifications'] });
    },
    onError: (err: Error) => addToast('error', err.message),
  });

  const buySubMutation = useMutation({
    mutationFn: (planId: string) => bookingService.purchaseSubscription(planId),
    onSuccess: (sub) => {
      addToast('success', `Abbonamento attivato! Codice: ${sub.code}`);
      queryClient.invalidateQueries({ queryKey: ['my-subscriptions'] });
    },
    onError: (err: Error) => addToast('error', err.message),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationService.markAsRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-notifications'] }),
  });

  if (bookingsQuery.isLoading) return <LoadingSpinner />;

  const orders = bookingsQuery.data || [];
  const subs = subsQuery.data || [];
  const plans = plansQuery.data || [];
  const notifications = notificationsQuery.data || [];

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-bold text-velvet-950">
        {t('bookings.title')}
      </h1>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* Prenotazioni */}
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-velvet-900">
            {t('bookings.orders')}
          </h2>

          {orders.length === 0 ? (
            <Card className="p-8 text-center text-slate-500">{t('bookings.noOrders')}</Card>
          ) : (
            orders.map((order) => {
              const show = order.performance?.show;
              const title = show
                ? locale === 'it'
                  ? show.titleIt
                  : show.titleEn
                : 'Spettacolo';

              const canCancel =
                order.status === 'CONFIRMED' || order.status === 'AWAITING_BOX_OFFICE';

              return (
                <Card key={order.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-slate-400">
                        {order.orderCode}
                      </span>
                      <h3 className="font-display text-xl font-bold text-velvet-950">
                        {title}
                      </h3>
                      {order.performance && (
                        <p className="text-xs text-slate-600">
                          {formatDateTime(order.performance.startsAt)} ·{' '}
                          {order.performance.hall?.theater?.name} —{' '}
                          {order.performance.hall?.name}
                        </p>
                      )}
                    </div>
                    <Badge
                      tone={
                        order.status === 'CONFIRMED'
                          ? 'emerald'
                          : order.status === 'AWAITING_BOX_OFFICE'
                            ? 'amber'
                            : 'red'
                      }
                    >
                      {order.status}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    {(order.tickets || []).map((tk) => (
                      <span
                        key={tk.id}
                        className="rounded-lg bg-ivory-100 px-2.5 py-1 font-semibold text-velvet-900"
                      >
                        {tk.seat?.rowLabel}
                        {tk.seat?.seatNumber} ({tk.holderFirstName} {tk.holderLastName})
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ivory-200 pt-3">
                    <span className="text-sm font-bold text-velvet-900">
                      {formatPrice(order.totalCents)} · {order.paymentMethod}
                    </span>

                    <div className="flex flex-wrap gap-2">
                      <Link
                        to={`/orders/${order.orderCode}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-velvet-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-velvet-800"
                      >
                        <TicketIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        Biglietti QR
                      </Link>
                      {canCancel && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          isLoading={refundMutation.isPending}
                          onClick={() => refundMutation.mutate(order.orderCode)}
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          {t('bookings.requestRefund')}
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>

        {/* Colonna destra: Abbonamenti & Notifiche */}
        <div className="space-y-6">
          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-gold-600" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-velvet-900">
                {t('bookings.subscriptions')}
              </h2>
            </div>

            {subs.map((sub) => (
              <div key={sub.id} className="rounded-xl bg-velvet-950 p-3.5 text-ivory-50">
                <p className="text-xs font-semibold text-gold-300">{sub.plan?.name}</p>
                <p className="font-mono text-sm font-bold">{sub.code}</p>
                <p className="mt-1 text-xs text-ivory-200">
                  {sub.remainingEntries} / {sub.totalEntries} {t('bookings.entriesLeft')}
                </p>
              </div>
            ))}

            {plans.length > 0 && (
              <div className="space-y-2 border-t border-ivory-200 pt-3">
                <p className="text-xs font-bold uppercase text-slate-500">
                  {t('bookings.buySubscription')}
                </p>
                {plans.map((plan) => (
                  <div
                    key={plan.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-ivory-200 p-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-velvet-900">{plan.name}</p>
                      <p className="text-slate-600">
                        {plan.totalEntries} ingressi · {formatPrice(plan.priceCents)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => buySubMutation.mutate(plan.id)}
                      isLoading={buySubMutation.isPending}
                    >
                      Acquista
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-velvet-700" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-velvet-900">
                {t('bookings.notifications')}
              </h2>
            </div>
            {notifications.length === 0 ? (
              <p className="text-xs text-slate-500">Nessuna notifica.</p>
            ) : (
              <ul className="space-y-2">
                {notifications.map((n) => (
                  <li
                    key={n.id}
                    className={`rounded-xl border p-3 text-xs ${
                      n.isRead
                        ? 'border-ivory-200 bg-white text-slate-600'
                        : 'border-gold-300 bg-amber-50/70 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{n.title}</span>
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => markReadMutation.mutate(n.id)}
                          className="text-[11px] font-semibold text-velvet-700 hover:underline"
                        >
                          Segna letta
                        </button>
                      )}
                    </div>
                    <p className="mt-1">{n.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
