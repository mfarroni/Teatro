import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  Clapperboard,
  Download,
  Mail,
  Printer,
  Tag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { theaterService } from '../services/theaterService';
import { showService } from '../services/showService';
import { adminService } from '../services/adminService';
import { useUiStore } from '../store/uiStore';
import { useI18n } from '../i18n';
import type { Hall, UserRole } from '../types';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Button } from '../components/ui/Button';
import { SeatMapEditor } from '../components/domain/SeatMapEditor';

type AdminTab = 'theaters' | 'shows' | 'promos' | 'users' | 'reports' | 'devEmails';

export const AdminPage: React.FC = () => {
  const { t, formatPrice } = useI18n();
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<AdminTab>('theaters');

  // Form states Teatri & Sale
  const [theaterName, setTheaterName] = useState('');
  const [theaterCity, setTheaterCity] = useState('');
  const [theaterAddress, setTheaterAddress] = useState('');
  const [selectedTheaterId, setSelectedTheaterId] = useState('');
  const [hallName, setHallName] = useState('');
  const [editingHall, setEditingHall] = useState<Hall | null>(null);

  // Form states Spettacoli & Repliche
  const [titleIt, setTitleIt] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [descIt, setDescIt] = useState('');
  const [descEn, setDescEn] = useState('');
  const [genre, setGenre] = useState('Prosa');
  const [durationMinutes, setDurationMinutes] = useState('120');
  const [perfShowId, setPerfShowId] = useState('');
  const [perfHallId, setPerfHallId] = useState('');
  const [perfDate, setPerfDate] = useState('');
  const [perfPriceEuro, setPerfPriceEuro] = useState('');

  // Form states Promo / Voucher / Abbonamenti
  const [promoCode, setPromoCode] = useState('');
  const [promoPercent, setPromoPercent] = useState('20');
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherEuro, setVoucherEuro] = useState('50');
  const [planName, setPlanName] = useState('');
  const [planEntries, setPlanEntries] = useState('5');
  const [planEuro, setPlanEuro] = useState('100');

  const theatersQuery = useQuery({
    queryKey: ['theaters'],
    queryFn: theaterService.listTheaters,
  });

  const showsQuery = useQuery({
    queryKey: ['shows-admin'],
    queryFn: () => showService.listShows(),
  });

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: adminService.listUsers,
    enabled: activeTab === 'users',
  });

  const promosQuery = useQuery({
    queryKey: ['admin-promos'],
    queryFn: adminService.listPromos,
    enabled: activeTab === 'promos',
  });

  const vouchersQuery = useQuery({
    queryKey: ['admin-vouchers'],
    queryFn: adminService.listVouchers,
    enabled: activeTab === 'promos',
  });

  const reportQuery = useQuery({
    queryKey: ['admin-report'],
    queryFn: () => adminService.getRevenueReport(),
    enabled: activeTab === 'reports',
  });

  const emailsQuery = useQuery({
    queryKey: ['admin-dev-emails'],
    queryFn: adminService.listDevEmails,
    enabled: activeTab === 'devEmails',
  });

  const createTheaterMut = useMutation({
    mutationFn: () =>
      theaterService.createTheater({
        name: theaterName,
        city: theaterCity,
        address: theaterAddress,
      }),
    onSuccess: () => {
      setTheaterName('');
      setTheaterCity('');
      setTheaterAddress('');
      addToast('success', 'Teatro creato');
      queryClient.invalidateQueries({ queryKey: ['theaters'] });
    },
    onError: (e: Error) => addToast('error', e.message),
  });

  const createHallMut = useMutation({
    mutationFn: () =>
      theaterService.createHall(selectedTheaterId, {
        name: hallName,
        rowsCount: 6,
        colsCount: 10,
      }),
    onSuccess: async (hall) => {
      setHallName('');
      addToast('success', `Sala "${hall.name}" creata!`);
      await queryClient.invalidateQueries({ queryKey: ['theaters'] });
      const fullHall = await theaterService.getHall(hall.id);
      setEditingHall(fullHall);
    },
    onError: (e: Error) => addToast('error', e.message),
  });

  const createShowMut = useMutation({
    mutationFn: () =>
      showService.createShow({
        titleIt,
        titleEn: titleEn || titleIt,
        descriptionIt: descIt || titleIt,
        descriptionEn: descEn || descIt || titleIt,
        genre,
        durationMinutes: Number(durationMinutes) || 90,
      }),
    onSuccess: () => {
      setTitleIt('');
      setTitleEn('');
      setDescIt('');
      setDescEn('');
      addToast('success', 'Spettacolo creato');
      queryClient.invalidateQueries({ queryKey: ['shows-admin'] });
    },
    onError: (e: Error) => addToast('error', e.message),
  });

  const createPerfMut = useMutation({
    mutationFn: async () => {
      const hall = await theaterService.getHall(perfHallId);
      const customCents = perfPriceEuro
        ? Math.round(Number(perfPriceEuro) * 100)
        : null;
      const sectorPrices = (hall.sectors || []).map((s) => ({
        sectorId: s.id,
        priceCents: customCents ?? s.basePrice,
      }));
      return showService.createPerformance({
        showId: perfShowId,
        hallId: perfHallId,
        startsAt: new Date(perfDate).toISOString(),
        sectorPrices,
      });
    },
    onSuccess: () => {
      addToast('success', 'Replica programmata!');
      queryClient.invalidateQueries({ queryKey: ['shows-admin'] });
    },
    onError: (e: Error) => addToast('error', e.message),
  });

  const handleOpenHallEditor = async (hallId: string) => {
    const full = await theaterService.getHall(hallId);
    setEditingHall(full);
  };

  const handleExportCsv = async () => {
    const csv = await adminService.exportRevenueCsv();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'report-incassi-teatro.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const theaters = theatersQuery.data || [];
  const shows = showsQuery.data || [];
  const allHalls = theaters.flatMap((th) =>
    (th.halls || []).map((h) => ({ ...h, theaterName: th.name }))
  );

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold text-velvet-950">
        {t('admin.title')}
      </h1>

      <div className="no-print flex flex-wrap gap-2 border-b border-ivory-200 pb-3">
        {(
          [
            ['theaters', t('admin.tabs.theaters'), Building2],
            ['shows', t('admin.tabs.shows'), Clapperboard],
            ['promos', t('admin.tabs.promos'), Tag],
            ['users', t('admin.tabs.users'), Users],
            ['reports', t('admin.tabs.reports'), TrendingUp],
            ['devEmails', t('admin.tabs.devEmails'), Mail],
          ] as const
        ).map(([key, label, Icon]) => (
          <Button
            key={key}
            type="button"
            size="sm"
            variant={activeTab === key ? 'primary' : 'outline'}
            onClick={() => setActiveTab(key)}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </Button>
        ))}
      </div>

      {/* TAB TEATRI & SALE */}
      {activeTab === 'theaters' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5 space-y-3">
              <h2 className="font-display text-xl font-bold text-velvet-900">
                Nuovo Teatro
              </h2>
              <Input
                label="Nome Teatro"
                value={theaterName}
                onChange={(e) => setTheaterName(e.target.value)}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Città"
                  value={theaterCity}
                  onChange={(e) => setTheaterCity(e.target.value)}
                />
                <Input
                  label="Indirizzo"
                  value={theaterAddress}
                  onChange={(e) => setTheaterAddress(e.target.value)}
                />
              </div>
              <Button
                type="button"
                isLoading={createTheaterMut.isPending}
                onClick={() => createTheaterMut.mutate()}
              >
                Crea Teatro
              </Button>
            </Card>

            <Card className="p-5 space-y-3">
              <h2 className="font-display text-xl font-bold text-velvet-900">
                Aggiungi Sala a Teatro
              </h2>
              <Select
                label="Teatro"
                value={selectedTheaterId}
                onChange={(e) => setSelectedTheaterId(e.target.value)}
              >
                <option value="">Seleziona teatro</option>
                {theaters.map((th) => (
                  <option key={th.id} value={th.id}>
                    {th.name} ({th.city})
                  </option>
                ))}
              </Select>
              <Input
                label="Nome Sala"
                value={hallName}
                onChange={(e) => setHallName(e.target.value)}
                placeholder="Es. Sala Grande"
              />
              <Button
                type="button"
                disabled={!selectedTheaterId || !hallName}
                isLoading={createHallMut.isPending}
                onClick={() => createHallMut.mutate()}
              >
                Crea Sala e Configura Mappa
              </Button>
            </Card>
          </div>

          <Card className="p-5 space-y-3">
            <h2 className="font-display text-xl font-bold text-velvet-900">
              Teatri e Sale configurate
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              {theaters.map((th) => (
                <div key={th.id} className="rounded-xl border border-ivory-200 p-4 space-y-2">
                  <h3 className="font-bold text-velvet-900">
                    {th.name} ({th.city})
                  </h3>
                  <p className="text-xs text-slate-500">{th.address}</p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {(th.halls || []).map((h) => (
                      <Button
                        key={h.id}
                        type="button"
                        size="sm"
                        variant={editingHall?.id === h.id ? 'primary' : 'outline'}
                        onClick={() => handleOpenHallEditor(h.id)}
                      >
                        Mappa: {h.name} ({h.capacity} posti)
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {editingHall && (
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-velvet-900">
                  Editor Mappa Sala: {editingHall.name}
                </h2>
                <Button type="button" variant="ghost" onClick={() => setEditingHall(null)}>
                  Chiudi
                </Button>
              </div>
              <SeatMapEditor
                key={editingHall.id}
                hall={editingHall}
                onSave={async (payload) => {
                  const updated = await theaterService.saveHallMap(editingHall.id, payload);
                  setEditingHall(updated);
                  queryClient.invalidateQueries({ queryKey: ['theaters'] });
                  addToast('success', 'Mappa sala salvata!');
                }}
              />
            </Card>
          )}
        </div>
      )}

      {/* TAB SPETTACOLI & REPLICHE */}
      {activeTab === 'shows' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5 space-y-3">
            <h2 className="font-display text-xl font-bold text-velvet-900">
              Nuovo Spettacolo
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Titolo (IT)"
                value={titleIt}
                onChange={(e) => setTitleIt(e.target.value)}
              />
              <Input
                label="Title (EN)"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
              />
            </div>
            <Input
              label="Descrizione (IT)"
              value={descIt}
              onChange={(e) => setDescIt(e.target.value)}
            />
            <Input
              label="Description (EN)"
              value={descEn}
              onChange={(e) => setDescEn(e.target.value)}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Genere" value={genre} onChange={(e) => setGenre(e.target.value)} />
              <Input
                label="Durata (minuti)"
                type="number"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
              />
            </div>
            <Button
              type="button"
              isLoading={createShowMut.isPending}
              onClick={() => createShowMut.mutate()}
            >
              Crea Spettacolo
            </Button>
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="font-display text-xl font-bold text-velvet-900">
              Nuova Replica
            </h2>
            <Select
              label="Spettacolo"
              value={perfShowId}
              onChange={(e) => setPerfShowId(e.target.value)}
            >
              <option value="">Seleziona spettacolo</option>
              {shows.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.titleIt}
                </option>
              ))}
            </Select>
            <Select
              label="Sala"
              value={perfHallId}
              onChange={(e) => setPerfHallId(e.target.value)}
            >
              <option value="">Seleziona sala</option>
              {allHalls.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.theaterName} — {h.name}
                </option>
              ))}
            </Select>
            <Input
              label="Data e Ora"
              type="datetime-local"
              value={perfDate}
              onChange={(e) => setPerfDate(e.target.value)}
            />
            <Input
              label="Prezzo custom unico € (opzionale, altrimenti usa listino settori sala)"
              type="number"
              value={perfPriceEuro}
              onChange={(e) => setPerfPriceEuro(e.target.value)}
            />
            <Button
              type="button"
              disabled={!perfShowId || !perfHallId || !perfDate}
              isLoading={createPerfMut.isPending}
              onClick={() => createPerfMut.mutate()}
            >
              Programma Replica
            </Button>
          </Card>
        </div>
      )}

      {/* TAB PROMO / VOUCHER / ABBONAMENTI */}
      {activeTab === 'promos' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-velvet-900">Codice Promo</h2>
            <Input
              label="Codice"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
              placeholder="TEATRO20"
            />
            <Input
              label="Sconto %"
              type="number"
              value={promoPercent}
              onChange={(e) => setPromoPercent(e.target.value)}
            />
            <Button
              type="button"
              onClick={async () => {
                await adminService.createPromo({
                  code: promoCode,
                  discountType: 'PERCENTAGE',
                  discountValue: Number(promoPercent),
                  maxUses: 100,
                });
                setPromoCode('');
                queryClient.invalidateQueries({ queryKey: ['admin-promos'] });
                addToast('success', 'Codice promo creato');
              }}
            >
              Crea Promo
            </Button>
            <ul className="space-y-1 pt-2 text-xs text-slate-600">
              {(promosQuery.data || []).map((p) => (
                <li key={p.id}>
                  <strong>{p.code}</strong> · {p.discountValue}
                  {p.discountType === 'PERCENTAGE' ? '%' : '¢'} ({p.usedCount}/{p.maxUses})
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-velvet-900">Voucher</h2>
            <Input
              label="Codice Voucher"
              value={voucherCode}
              onChange={(e) => setVoucherCode(e.target.value)}
              placeholder="GIFT50"
            />
            <Input
              label="Valore €"
              type="number"
              value={voucherEuro}
              onChange={(e) => setVoucherEuro(e.target.value)}
            />
            <Button
              type="button"
              onClick={async () => {
                await adminService.createVoucher({
                  code: voucherCode,
                  initialAmountCents: Math.round(Number(voucherEuro) * 100),
                });
                setVoucherCode('');
                queryClient.invalidateQueries({ queryKey: ['admin-vouchers'] });
                addToast('success', 'Voucher creato');
              }}
            >
              Crea Voucher
            </Button>
            <ul className="space-y-1 pt-2 text-xs text-slate-600">
              {(vouchersQuery.data || []).map((v) => (
                <li key={v.id}>
                  <strong>{v.code}</strong> · Residuo {formatPrice(v.remainingAmountCents)}
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-velvet-900">
              Piano Abbonamento
            </h2>
            <Input
              label="Nome Piano"
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              placeholder="Carnet 5 Spettacoli"
            />
            <Input
              label="Numero Ingressi"
              type="number"
              value={planEntries}
              onChange={(e) => setPlanEntries(e.target.value)}
            />
            <Input
              label="Prezzo €"
              type="number"
              value={planEuro}
              onChange={(e) => setPlanEuro(e.target.value)}
            />
            <Button
              type="button"
              onClick={async () => {
                await adminService.createSubscriptionPlan({
                  name: planName,
                  description: `Abbonamento ${planEntries} ingressi`,
                  totalEntries: Number(planEntries),
                  priceCents: Math.round(Number(planEuro) * 100),
                });
                setPlanName('');
                addToast('success', 'Piano abbonamento creato');
              }}
            >
              Crea Abbonamento
            </Button>
          </Card>
        </div>
      )}

      {/* TAB UTENTI */}
      {activeTab === 'users' && (
        <Card className="overflow-x-auto p-5">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ivory-200 text-xs uppercase text-slate-500">
                <th className="py-2">Nome</th>
                <th className="py-2">Email</th>
                <th className="py-2">Provider</th>
                <th className="py-2">Ruolo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {(usersQuery.data || []).map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 font-semibold">
                    {u.firstName} {u.lastName}
                  </td>
                  <td className="py-2.5">{u.email}</td>
                  <td className="py-2.5 text-xs">{u.authProvider}</td>
                  <td className="py-2.5">
                    <select
                      aria-label={`Ruolo di ${u.email}`}
                      value={u.role}
                      onChange={async (e) => {
                        await adminService.updateUserRole(u.id, e.target.value as UserRole);
                        queryClient.invalidateQueries({ queryKey: ['admin-users'] });
                        addToast('success', 'Ruolo aggiornato');
                      }}
                      className="rounded border border-slate-300 px-2 py-1 text-xs"
                    >
                      <option value="SPECTATOR">SPECTATOR</option>
                      <option value="OPERATOR">OPERATOR</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* TAB REPORT INCASSI */}
      {activeTab === 'reports' && reportQuery.data && (
        <div className="space-y-6">
          <div className="no-print flex flex-wrap gap-2 justify-end">
            <Button type="button" variant="outline" onClick={handleExportCsv}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Esporta CSV
            </Button>
            <Button type="button" variant="outline" onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              Stampa / PDF
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <span className="text-xs font-bold uppercase text-slate-500">Incasso Totale</span>
              <p className="mt-1 text-2xl font-bold text-velvet-900">
                {formatPrice(reportQuery.data.summary.totalRevenueCents)}
              </p>
            </Card>
            <Card className="p-4">
              <span className="text-xs font-bold uppercase text-slate-500">Stripe</span>
              <p className="mt-1 text-2xl font-bold text-emerald-700">
                {formatPrice(reportQuery.data.summary.stripeRevenueCents)}
              </p>
            </Card>
            <Card className="p-4">
              <span className="text-xs font-bold uppercase text-slate-500">Botteghino</span>
              <p className="mt-1 text-2xl font-bold text-amber-700">
                {formatPrice(reportQuery.data.summary.boxOfficeRevenueCents)}
              </p>
            </Card>
            <Card className="p-4">
              <span className="text-xs font-bold uppercase text-slate-500">Rimborsi Emessi</span>
              <p className="mt-1 text-2xl font-bold text-red-700">
                {formatPrice(reportQuery.data.summary.refundedCents)}
              </p>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5 space-y-3">
              <h2 className="font-display text-lg font-bold text-velvet-900">
                Incassi per Spettacolo
              </h2>
              <ul className="divide-y divide-ivory-200 text-sm">
                {reportQuery.data.byShow.map((row) => (
                  <li key={row.showId} className="flex justify-between py-2">
                    <span>
                      {row.titleIt} ({row.ticketsSold} biglietti)
                    </span>
                    <strong>{formatPrice(row.revenueCents)}</strong>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="p-5 space-y-3">
              <h2 className="font-display text-lg font-bold text-velvet-900">
                Incassi per Teatro
              </h2>
              <ul className="divide-y divide-ivory-200 text-sm">
                {reportQuery.data.byTheater.map((row) => (
                  <li key={row.theaterId} className="flex justify-between py-2">
                    <span>
                      {row.theaterName} ({row.ticketsSold} biglietti)
                    </span>
                    <strong>{formatPrice(row.revenueCents)}</strong>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      )}

      {/* TAB EMAIL DEV */}
      {activeTab === 'devEmails' && (
        <Card className="p-5 space-y-3">
          <h2 className="font-display text-xl font-bold text-velvet-900">
            Log Email Simulate (Ambiente Locale)
          </h2>
          {(emailsQuery.data || []).length === 0 ? (
            <p className="text-sm text-slate-500">Nessuna email inviata.</p>
          ) : (
            <div className="space-y-3">
              {(emailsQuery.data || []).map((em) => (
                <div key={em.id} className="rounded-xl border border-ivory-200 p-3 text-xs">
                  <p className="font-bold text-velvet-900">
                    A: {em.to} — {em.subject}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-slate-700">{em.body}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
};
