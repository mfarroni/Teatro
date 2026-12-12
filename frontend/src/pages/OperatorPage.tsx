import React, { useState } from 'react';
import { QrCode, Search, CheckCircle2, Store, RotateCcw } from 'lucide-react';
import { operatorService } from '../services/operatorService';
import { useUiStore } from '../store/uiStore';
import { useI18n } from '../i18n';
import type { Reservation } from '../types';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

export const OperatorPage: React.FC = () => {
  const { t, formatPrice, formatDateTime } = useI18n();
  const addToast = useUiStore((s) => s.addToast);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Reservation[]>([]);
  const [searching, setSearching] = useState(false);

  const [ticketCodeInput, setTicketCodeInput] = useState('');
  const [validating, setValidating] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearching(true);
    try {
      const data = await operatorService.searchBookings(query);
      setResults(data);
    } catch (err) {
      addToast('error', (err as Error).message);
    } finally {
      setSearching(false);
    }
  };

  const handleConfirmBoxOffice = async (orderCode: string) => {
    try {
      const updated = await operatorService.confirmBoxOfficePayment(orderCode);
      setResults((prev) => prev.map((r) => (r.orderCode === orderCode ? updated : r)));
      addToast('success', `Incasso botteghino confermato per ${orderCode}`);
    } catch (err) {
      addToast('error', (err as Error).message);
    }
  };

  const handleRefundBoxOffice = async (orderCode: string) => {
    try {
      const updated = await operatorService.refundBoxOfficeOrder(orderCode);
      setResults((prev) => prev.map((r) => (r.orderCode === orderCode ? updated : r)));
      addToast('success', `Rimborso botteghino registrato per ${orderCode}`);
    } catch (err) {
      addToast('error', (err as Error).message);
    }
  };

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketCodeInput.trim()) return;
    setValidating(true);
    try {
      const res = await operatorService.validateTicketCheckIn(ticketCodeInput.trim());
      addToast(
        'success',
        `Ingresso valido! Posto ${res.ticket.seat?.rowLabel}${res.ticket.seat?.seatNumber} (${res.ticket.holderFirstName} ${res.ticket.holderLastName})`
      );
      setTicketCodeInput('');
    } catch (err) {
      addToast('error', (err as Error).message);
    } finally {
      setValidating(false);
    }
  };

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-bold text-velvet-950">
        {t('operator.title')}
      </h1>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Validazione QR */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-velvet-700" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-velvet-900">
              {t('operator.validateTicket')}
            </h2>
          </div>
          <form onSubmit={handleCheckIn} className="flex gap-2">
            <div className="flex-1">
              <Input
                value={ticketCodeInput}
                onChange={(e) => setTicketCodeInput(e.target.value)}
                placeholder={t('operator.qrInput')}
              />
            </div>
            <Button type="submit" isLoading={validating}>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Valida
            </Button>
          </form>
        </Card>

        {/* Ricerca prenotazioni */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Search className="h-5 w-5 text-velvet-700" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-velvet-900">
              Verifica Prenotazioni & Botteghino
            </h2>
          </div>
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="flex-1">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('operator.searchPlaceholder')}
              />
            </div>
            <Button type="submit" isLoading={searching}>
              {t('operator.search')}
            </Button>
          </form>
        </Card>
      </div>

      {/* Risultati */}
      <div className="space-y-4">
        {results.map((order) => (
          <Card key={order.id} className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-sm font-bold text-velvet-900">
                  {order.orderCode}
                </span>
                <p className="text-xs text-slate-600">
                  {order.performance?.show?.titleIt} ·{' '}
                  {order.performance && formatDateTime(order.performance.startsAt)}
                </p>
                <p className="text-xs text-slate-500">
                  Cliente: {order.guestEmail || 'Utente registrato'} · Totale:{' '}
                  <strong>{formatPrice(order.totalCents)}</strong> ({order.paymentMethod})
                </p>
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
                  className={`rounded-lg border px-2.5 py-1 ${
                    tk.isCheckedIn
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      : 'border-ivory-200 bg-ivory-50'
                  }`}
                >
                  {tk.ticketCode} · Posto {tk.seat?.rowLabel}
                  {tk.seat?.seatNumber} ({tk.holderFirstName} {tk.holderLastName}){' '}
                  {tk.isCheckedIn ? '✓ Entrato' : ''}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {order.status === 'AWAITING_BOX_OFFICE' && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleConfirmBoxOffice(order.orderCode)}
                >
                  <Store className="h-4 w-4" aria-hidden="true" />
                  {t('operator.confirmBoxOffice')}
                </Button>
              )}
              {order.paymentMethod === 'BOX_OFFICE' && order.status === 'CONFIRMED' && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleRefundBoxOffice(order.orderCode)}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  {t('operator.refundBoxOffice')}
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
