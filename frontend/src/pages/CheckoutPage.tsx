import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, CreditCard, Store, Tag, Users } from 'lucide-react';
import { useCartStore } from '../store/cartStore';
import { useAuth } from '../hooks/useAuth';
import { useCountdown } from '../hooks/useCountdown';
import { bookingService } from '../services/bookingService';
import { useUiStore } from '../store/uiStore';
import { useI18n } from '../i18n';
import type { PaymentMethod, PromoValidationResult, TicketNamingMode } from '../types';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { t, formatPrice } = useI18n();
  const { user, isAuthenticated } = useAuth();
  const cart = useCartStore();
  const addToast = useUiStore((s) => s.addToast);
  const { formatted, isExpired } = useCountdown(cart.expiresAt);

  const [guestFirstName, setGuestFirstName] = useState(user?.firstName || '');
  const [guestLastName, setGuestLastName] = useState(user?.lastName || '');
  const [guestEmail, setGuestEmail] = useState(user?.email || '');

  const [namingMode, setNamingMode] = useState<TicketNamingMode>('INDIVIDUAL');
  const [groupFirstName, setGroupFirstName] = useState(user?.firstName || '');
  const [groupLastName, setGroupLastName] = useState(user?.lastName || '');
  const [seatHolders, setSeatHolders] = useState<
    Record<string, { firstName: string; lastName: string }>
  >({});

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoValidationResult | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('STRIPE');
  const [submitting, setSubmitting] = useState(false);

  if (!cart.performanceId || !cart.lockSessionId || cart.selectedSeats.length === 0) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center space-y-4">
        <p className="text-slate-600">{t('seats.noneSelected')}</p>
        <Button type="button" onClick={() => navigate('/')}>
          {t('nav.catalog')}
        </Button>
      </Card>
    );
  }

  const subtotalCents = cart.selectedSeats.reduce((acc, s) => acc + s.priceCents, 0);
  const discountCents = appliedPromo ? appliedPromo.discountCents : 0;
  const totalCents = Math.max(0, subtotalCents - discountCents);

  const handleApplyPromo = async () => {
    if (!promoInput.trim() || !cart.performanceId) return;
    try {
      const res = await bookingService.validateDiscount(
        cart.performanceId,
        cart.selectedSeats.map((s) => s.id),
        promoInput.trim()
      );
      setAppliedPromo(res);
      addToast('success', res.message || 'Codice applicato!');
    } catch (err) {
      setAppliedPromo(null);
      addToast('error', (err as Error).message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isExpired) {
      addToast('error', t('seats.timerExpired'));
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        performanceId: cart.performanceId!,
        lockSessionId: cart.lockSessionId!,
        seatIds: cart.selectedSeats.map((s) => s.id),
        namingMode,
        paymentMethod,
        guestInfo: !isAuthenticated
          ? {
              email: guestEmail,
              firstName: guestFirstName,
              lastName: guestLastName,
            }
          : undefined,
        groupLeaderName:
          namingMode === 'GROUP_LEADER'
            ? {
                firstName: groupFirstName || guestFirstName || user?.firstName || 'Ospite',
                lastName: groupLastName || guestLastName || user?.lastName || 'Gruppo',
              }
            : undefined,
        seatHolders:
          namingMode === 'INDIVIDUAL'
            ? cart.selectedSeats.map((s) => ({
                seatId: s.id,
                firstName:
                  seatHolders[s.id]?.firstName || guestFirstName || user?.firstName || 'Spettatore',
                lastName:
                  seatHolders[s.id]?.lastName || guestLastName || user?.lastName || s.seatNumber,
              }))
            : undefined,
        promoCode: appliedPromo?.code,
      };

      const res = await bookingService.createReservation(payload);
      let finalOrder = res.reservation;

      if (paymentMethod === 'STRIPE' && res.reservation.status !== 'CONFIRMED') {
        finalOrder = await bookingService.confirmStripePayment(
          res.reservation.orderCode,
          res.reservation.stripePaymentIntentId || `pi_sim_${res.reservation.orderCode}`,
          res.reservation.guestAccessToken || undefined
        );
      }

      cart.clearCart();
      addToast('success', `Ordine ${finalOrder.orderCode} completato!`);
      const qs = finalOrder.guestAccessToken
        ? `?token=${encodeURIComponent(finalOrder.guestAccessToken)}`
        : '';
      navigate(`/orders/${finalOrder.orderCode}${qs}`);
    } catch (err) {
      addToast('error', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-velvet-950">
          {t('checkout.title')}
        </h1>
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold ${
            isExpired
              ? 'border-red-300 bg-red-50 text-red-800'
              : 'border-amber-300 bg-amber-50 text-amber-900'
          }`}
        >
          <Clock className="h-4 w-4" aria-hidden="true" />
          <span>
            {t('seats.timerLabel')}: {formatted}
          </span>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {/* Dati acquirente / guest */}
          {!isAuthenticated && (
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-velvet-900">
                  {t('checkout.guestInfo')}
                </h2>
                <Badge tone="gold">{t('checkout.guestBadge')}</Badge>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label={t('checkout.firstName')}
                  required
                  value={guestFirstName}
                  onChange={(e) => setGuestFirstName(e.target.value)}
                />
                <Input
                  label={t('checkout.lastName')}
                  required
                  value={guestLastName}
                  onChange={(e) => setGuestLastName(e.target.value)}
                />
                <Input
                  label={t('checkout.email')}
                  type="email"
                  required
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                />
              </div>
            </Card>
          )}

          {/* Intestazione biglietti */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-velvet-700" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-velvet-900">
                {t('checkout.namingMode')}
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-ivory-200 p-3 hover:bg-ivory-50">
                <input
                  type="radio"
                  name="namingMode"
                  checked={namingMode === 'INDIVIDUAL'}
                  onChange={() => setNamingMode('INDIVIDUAL')}
                />
                <span className="text-sm font-semibold">{t('checkout.namingIndividual')}</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-ivory-200 p-3 hover:bg-ivory-50">
                <input
                  type="radio"
                  name="namingMode"
                  checked={namingMode === 'GROUP_LEADER'}
                  onChange={() => setNamingMode('GROUP_LEADER')}
                />
                <span className="text-sm font-semibold">{t('checkout.namingGroupLeader')}</span>
              </label>
            </div>

            {namingMode === 'GROUP_LEADER' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label={`${t('checkout.groupLeaderLabel')} (${t('checkout.firstName')})`}
                  required
                  value={groupFirstName}
                  onChange={(e) => setGroupFirstName(e.target.value)}
                />
                <Input
                  label={`${t('checkout.groupLeaderLabel')} (${t('checkout.lastName')})`}
                  required
                  value={groupLastName}
                  onChange={(e) => setGroupLastName(e.target.value)}
                />
              </div>
            ) : (
              <div className="space-y-3">
                {cart.selectedSeats.map((seat) => (
                  <div
                    key={seat.id}
                    className="grid gap-3 rounded-xl bg-ivory-50 p-3 sm:grid-cols-[120px_1fr_1fr] sm:items-end"
                  >
                    <div className="text-sm font-bold text-velvet-900">
                      {t('ticket.seat')} {seat.rowLabel}
                      {seat.seatNumber}
                    </div>
                    <Input
                      label={t('checkout.firstName')}
                      required
                      value={seatHolders[seat.id]?.firstName || ''}
                      onChange={(e) =>
                        setSeatHolders((prev) => ({
                          ...prev,
                          [seat.id]: {
                            firstName: e.target.value,
                            lastName: prev[seat.id]?.lastName || '',
                          },
                        }))
                      }
                    />
                    <Input
                      label={t('checkout.lastName')}
                      required
                      value={seatHolders[seat.id]?.lastName || ''}
                      onChange={(e) =>
                        setSeatHolders((prev) => ({
                          ...prev,
                          [seat.id]: {
                            firstName: prev[seat.id]?.firstName || '',
                            lastName: e.target.value,
                          },
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Codici sconto, voucher, abbonamenti */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Tag className="h-5 w-5 text-velvet-700" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-velvet-900">
                {t('checkout.promoSection')}
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="flex-1 min-w-[200px]">
                <Input
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder={t('checkout.promoPlaceholder')}
                />
              </div>
              <Button type="button" variant="outline" onClick={handleApplyPromo}>
                {t('checkout.applyCode')}
              </Button>
            </div>
            {appliedPromo && (
              <p className="text-xs font-semibold text-emerald-700">
                {appliedPromo.code} ({appliedPromo.type}): -{formatPrice(appliedPromo.discountCents)}
              </p>
            )}
          </Card>

          {/* Metodo di pagamento */}
          <Card className="p-5 space-y-4">
            <h2 className="font-display text-xl font-bold text-velvet-900">
              {t('checkout.paymentMethod')}
            </h2>

            <div className="space-y-3">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-ivory-200 p-4 hover:bg-ivory-50">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'STRIPE'}
                  onChange={() => setPaymentMethod('STRIPE')}
                  className="mt-1"
                />
                <div>
                  <div className="flex items-center gap-2 font-semibold text-velvet-950">
                    <CreditCard className="h-4 w-4 text-velvet-700" aria-hidden="true" />
                    {t('checkout.payStripe')}
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{t('checkout.stripeNotice')}</p>
                </div>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-ivory-200 p-4 hover:bg-ivory-50">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'BOX_OFFICE'}
                  onChange={() => setPaymentMethod('BOX_OFFICE')}
                  className="mt-1"
                />
                <div>
                  <div className="flex items-center gap-2 font-semibold text-velvet-950">
                    <Store className="h-4 w-4 text-velvet-700" aria-hidden="true" />
                    {t('checkout.payBoxOffice')}
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{t('checkout.boxOfficeNotice')}</p>
                </div>
              </label>
            </div>
          </Card>
        </div>

        {/* Riepilogo */}
        <Card className="h-fit p-5 space-y-4 sticky top-24">
          <h2 className="font-display text-xl font-bold text-velvet-900">Riepilogo</h2>
          <ul className="divide-y divide-ivory-200 text-sm">
            {cart.selectedSeats.map((seat) => (
              <li key={seat.id} className="flex justify-between py-2">
                <span>
                  Posto {seat.rowLabel}
                  {seat.seatNumber}
                </span>
                <span className="font-semibold">{formatPrice(seat.priceCents)}</span>
              </li>
            ))}
          </ul>

          <div className="space-y-1.5 border-t border-ivory-200 pt-3 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>{t('seats.subtotal')}</span>
              <span>{formatPrice(subtotalCents)}</span>
            </div>
            {discountCents > 0 && (
              <div className="flex justify-between font-semibold text-emerald-700">
                <span>{t('checkout.discount')}</span>
                <span>-{formatPrice(discountCents)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 text-lg font-bold text-velvet-950">
              <span>{t('checkout.total')}</span>
              <span>{formatPrice(totalCents)}</span>
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={isExpired}
            isLoading={submitting}
          >
            {t('checkout.confirmOrder')}
          </Button>

          <p className="text-[11px] leading-relaxed text-slate-500">
            {t('checkout.termsRefund')}
          </p>
        </Card>
      </div>
    </form>
  );
};
