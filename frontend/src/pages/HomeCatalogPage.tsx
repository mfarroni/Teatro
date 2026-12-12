import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Sparkles } from 'lucide-react';
import { showService } from '../services/showService';
import { theaterService } from '../services/theaterService';
import { useI18n } from '../i18n';
import { ShowCard } from '../components/domain/ShowCard';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';

export const HomeCatalogPage: React.FC = () => {
  const { t } = useI18n();
  const [search, setSearch] = useState('');
  const [theaterId, setTheaterId] = useState('');
  const [city, setCity] = useState('');
  const [genre, setGenre] = useState('');
  const [accessibleOnly, setAccessibleOnly] = useState(false);

  const theatersQuery = useQuery({
    queryKey: ['theaters'],
    queryFn: theaterService.listTheaters,
  });

  const showsQuery = useQuery({
    queryKey: ['shows', { search, theaterId, city, genre, accessibleOnly }],
    queryFn: () =>
      showService.listShows({
        search: search || undefined,
        theaterId: theaterId || undefined,
        city: city || undefined,
        genre: genre || undefined,
        accessibleOnly,
      }),
  });

  const theaters = theatersQuery.data || [];
  const cities = Array.from(new Set(theaters.map((th) => th.city)));
  const shows = showsQuery.data || [];
  const genres = Array.from(new Set(shows.map((s) => s.genre)));

  return (
    <div className="space-y-10">
      {/* Hero section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-velvet-950 via-velvet-900 to-slate-950 px-6 py-12 text-ivory-50 shadow-stage sm:px-12 sm:py-16">
        <div className="relative z-10 max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/40 bg-gold-500/10 px-3 py-1 text-xs font-semibold text-gold-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {t('home.heroBadge')}
          </span>
          <h1 className="font-display text-3xl font-bold leading-tight text-white sm:text-5xl">
            {t('home.heroTitle')}
          </h1>
          <p className="text-base text-ivory-200/90 sm:text-lg">{t('home.heroSubtitle')}</p>
        </div>
      </section>

      {/* Filtri */}
      <section
        aria-label="Filtri catalogo"
        className="rounded-2xl border border-ivory-200 bg-white p-5 shadow-sm"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <div className="relative">
              <Input
                label={t('home.searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('home.searchPlaceholder')}
              />
              <Search
                className="pointer-events-none absolute right-3 top-8 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
            </div>
          </div>

          <Select
            label={t('home.allTheaters')}
            value={theaterId}
            onChange={(e) => setTheaterId(e.target.value)}
          >
            <option value="">{t('home.allTheaters')}</option>
            {theaters.map((th) => (
              <option key={th.id} value={th.id}>
                {th.name} ({th.city})
              </option>
            ))}
          </Select>

          <Select
            label={t('home.allCities')}
            value={city}
            onChange={(e) => setCity(e.target.value)}
          >
            <option value="">{t('home.allCities')}</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>

          <Select
            label={t('home.allGenres')}
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
          >
            <option value="">{t('home.allGenres')}</option>
            {genres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </Select>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ivory-200 pt-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={accessibleOnly}
              onChange={(e) => setAccessibleOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-velvet-700"
            />
            {t('home.onlyAccessible')}
          </label>
          <span className="text-xs font-semibold text-slate-500">
            {shows.length} {t('home.showsAvailable')}
          </span>
        </div>
      </section>

      {/* Griglia spettacoli */}
      {showsQuery.isLoading ? (
        <LoadingSpinner />
      ) : shows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center text-slate-500">
          {t('home.noShows')}
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shows.map((show) => (
            <ShowCard key={show.id} show={show} />
          ))}
        </div>
      )}
    </div>
  );
};
