import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2, Clock, MapPin, Calendar } from 'lucide-react';
import type { Reservation, Ticket } from '../../types';
import { useI18n } from '../../i18n';
import { Badge } from '../ui/Badge';

interface TicketCardProps {
  ticket: Ticket;
  reservation: Reservation;
}

export const TicketCard: React.FC<TicketCardProps> = ({ ticket, reservation }) => {
  const { locale, t, formatPrice, formatDateTime } = useI18n();
  const perf = reservation.performance;
  const show = perf?.show;
  const hall = perf?.hall;
  const theater = hall?.theater;
  const showTitle = show
    ? locale === 'it'
      ? show.titleIt
      : show.titleEn
    : 'Spettacolo';

  const isPendingBoxOffice = reservation.status === 'AWAITING_BOX_OFFICE';

  return (
    <article className="overflow-hidden rounded-2xl border-2 border-velvet-200 bg-white shadow-sm print:break-inside-avoid">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-velvet-900 px-5 py-3 text-ivory-50">
        <div>
          <span className="text-[11px] uppercase tracking-widest text-gold-300">
            {theater?.name} · {hall?.name}
          </span>
          <h3 className="font-display text-lg font-bold text-white">{showTitle}</h3>
        </div>
        {ticket.isCheckedIn ? (
          <Badge tone="emerald">
            <CheckCircle2 className="h-3.5 w-3.5" /> {t('ticket.checkedIn')}
          </Badge>
        ) : isPendingBoxOffice ? (
          <Badge tone="amber">
            <Clock className="h-3.5 w-3.5" /> {t('ticket.awaitingPayment')}
          </Badge>
        ) : (
          <Badge tone="gold">{t('ticket.valid')}</Badge>
        )}
      </div>

      <div className="grid gap-4 p-5 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="space-y-2 text-sm">
          <div className="flex flex-wrap gap-4 text-xs text-slate-600">
            {perf && (
              <span className="inline-flex items-center gap-1 font-semibold text-velvet-800">
                <Calendar className="h-3.5 w-3.5" />
                {formatDateTime(perf.startsAt)}
              </span>
            )}
            {theater && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {theater.address}, {theater.city}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl bg-ivory-50 p-3 sm:grid-cols-4">
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-400">
                {t('ticket.holder')}
              </span>
              <span className="font-semibold text-slate-900">
                {ticket.holderFirstName} {ticket.holderLastName}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-400">
                {t('ticket.sector')}
              </span>
              <span className="font-semibold text-slate-900">
                {ticket.seat?.sector?.name || '-'}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-400">
                {t('ticket.seat')}
              </span>
              <span className="text-base font-bold text-velvet-800">
                {ticket.seat?.rowLabel}
                {ticket.seat?.seatNumber}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-400">
                Prezzo
              </span>
              <span className="font-semibold text-slate-900">
                {formatPrice(ticket.pricePaidCents)}
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            {t('ticket.orderCode')}: <strong>{reservation.orderCode}</strong> · Ticket ID:{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px]">
              {ticket.ticketCode}
            </code>
          </p>
        </div>

        <div className="flex flex-col items-center justify-center rounded-xl border border-ivory-200 bg-white p-3">
          <QRCodeSVG value={ticket.qrPayload || ticket.ticketCode} size={112} level="M" />
          <span className="mt-1.5 font-mono text-[10px] text-slate-500">
            {ticket.ticketCode}
          </span>
        </div>
      </div>
    </article>
  );
};
