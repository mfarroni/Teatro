import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, ArrowRight } from 'lucide-react';
import type { Show } from '../../types';
import { useI18n } from '../../i18n';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';

export const ShowCard: React.FC<{ show: Show }> = ({ show }) => {
  const { locale, t, formatDateTime } = useI18n();
  const title = locale === 'it' ? show.titleIt : show.titleEn;
  const description = locale === 'it' ? show.descriptionIt : show.descriptionEn;
  const nextPerf = show.performances?.[0];

  return (
    <Card className="group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-stage">
      <div className="relative h-52 overflow-hidden bg-gradient-to-br from-velvet-900 via-velvet-800 to-slate-900">
        {show.posterUrl ? (
          <img
            src={show.posterUrl}
            alt={title}
            className="h-full w-full object-cover opacity-90 transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center p-6 text-center">
            <span className="font-display text-2xl font-bold text-gold-300/90">{title}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-velvet-950/85 via-transparent to-transparent" />
        <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
          <Badge tone="gold">{show.genre}</Badge>
          <Badge tone="neutral">
            <Clock className="h-3 w-3" aria-hidden="true" />
            {show.durationMinutes} {t('home.duration')}
          </Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-xl font-bold text-velvet-900">{title}</h3>
        {show.director && (
          <p className="mt-0.5 text-xs font-medium text-slate-500">
            {t('show.director')}: {show.director}
          </p>
        )}
        <p className="mt-2.5 line-clamp-3 flex-1 text-sm text-slate-600">{description}</p>

        {nextPerf && (
          <div className="mt-4 space-y-1 rounded-xl bg-ivory-100 p-3 text-xs text-slate-700">
            <div className="flex items-center gap-1.5 font-semibold text-velvet-800">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{formatDateTime(nextPerf.startsAt)}</span>
            </div>
            {nextPerf.hall?.theater && (
              <div className="flex items-center gap-1.5 text-slate-600">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {nextPerf.hall.theater.name} — {nextPerf.hall.name} (
                  {nextPerf.hall.theater.city})
                </span>
              </div>
            )}
          </div>
        )}

        <Link
          to={`/shows/${show.id}`}
          className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-velvet-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-velvet-800"
        >
          {t('home.bookNow')}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
};
