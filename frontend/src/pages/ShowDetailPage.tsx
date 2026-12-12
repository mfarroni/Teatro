import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Calendar, Clock, MapPin, Ticket } from 'lucide-react';
import { showService } from '../services/showService';
import { useI18n } from '../i18n';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';

export const ShowDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { locale, t, formatDateTime, formatPrice } = useI18n();

  const { data: show, isLoading } = useQuery({
    queryKey: ['show', id],
    queryFn: () => showService.getShow(id!),
    enabled: Boolean(id),
  });

  if (isLoading) return <LoadingSpinner />;
  if (!show) return <p className="text-center text-slate-600">{t('common.error')}</p>;

  const title = locale === 'it' ? show.titleIt : show.titleEn;
  const description = locale === 'it' ? show.descriptionIt : show.descriptionEn;

  return (
    <div className="space-y-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-velvet-700 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('show.backToCatalog')}
      </Link>

      <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
        <div className="overflow-hidden rounded-3xl bg-velvet-950 shadow-stage">
          {show.posterUrl ? (
            <img src={show.posterUrl} alt={title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-80 items-center justify-center p-8 text-center">
              <span className="font-display text-3xl font-bold text-gold-300">{title}</span>
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <Badge tone="gold">{show.genre}</Badge>
            <Badge tone="velvet">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {show.durationMinutes} {t('home.duration')}
            </Badge>
          </div>

          <h1 className="font-display text-4xl font-bold text-velvet-950">{title}</h1>
          <p className="text-base leading-relaxed text-slate-700">{description}</p>

          <div className="grid gap-3 rounded-2xl bg-ivory-100 p-4 text-sm sm:grid-cols-2">
            {show.director && (
              <div>
                <span className="block text-xs font-bold uppercase text-slate-500">
                  {t('show.director')}
                </span>
                <span className="font-semibold text-slate-900">{show.director}</span>
              </div>
            )}
            {show.castInfo && (
              <div>
                <span className="block text-xs font-bold uppercase text-slate-500">
                  {t('show.cast')}
                </span>
                <span className="font-semibold text-slate-900">{show.castInfo}</span>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-2">
            <h2 className="font-display text-2xl font-bold text-velvet-900">
              {t('show.selectPerformance')}
            </h2>

            {!show.performances || show.performances.length === 0 ? (
              <p className="text-sm text-slate-500">{t('show.noPerformances')}</p>
            ) : (
              <div className="space-y-3">
                {show.performances.map((perf) => {
                  const minPrice =
                    perf.sectorPrices && perf.sectorPrices.length > 0
                      ? Math.min(...perf.sectorPrices.map((sp) => sp.priceCents))
                      : null;

                  return (
                    <Card
                      key={perf.id}
                      className="flex flex-wrap items-center justify-between gap-4 p-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 font-bold text-velvet-900">
                          <Calendar className="h-4 w-4 text-velvet-700" aria-hidden="true" />
                          <span>{formatDateTime(perf.startsAt)}</span>
                        </div>
                        {perf.hall && (
                          <div className="flex items-center gap-2 text-xs text-slate-600">
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {perf.hall.theater?.name} — {perf.hall.name} (
                              {perf.hall.theater?.city})
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-4">
                        {minPrice !== null && (
                          <span className="text-sm font-bold text-velvet-800">
                            da {formatPrice(minPrice)}
                          </span>
                        )}
                        <Link
                          to={`/performances/${perf.id}/seats`}
                          className="inline-flex items-center gap-2 rounded-xl bg-velvet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-velvet-800"
                        >
                          <Ticket className="h-4 w-4" aria-hidden="true" />
                          {t('show.chooseSeats')}
                        </Link>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
