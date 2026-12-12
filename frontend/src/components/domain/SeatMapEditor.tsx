import React, { useState } from 'react';
import { Accessibility, Ban, Plus, Save, Upload } from 'lucide-react';
import type { Hall } from '../../types';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import type { SaveHallMapPayload } from '../../services/theaterService';

interface SeatDraft {
  rowLabel: string;
  seatNumber: string;
  gridX: number;
  gridY: number;
  sectorName: string;
  isAccessible: boolean;
  isAdminReserved: boolean;
}

interface SectorDraft {
  name: string;
  color: string;
  basePrice: number;
}

interface SeatMapEditorProps {
  hall: Hall;
  onSave: (payload: SaveHallMapPayload) => Promise<void>;
}

const rowIndexToLabel = (idx: number) => String.fromCharCode(65 + (idx % 26));

export const SeatMapEditor: React.FC<SeatMapEditorProps> = ({ hall, onSave }) => {
  const [rowsCount, setRowsCount] = useState(hall.rowsCount || 6);
  const [colsCount, setColsCount] = useState(hall.colsCount || 10);
  const [mapImageUrl, setMapImageUrl] = useState(hall.mapImageUrl || '');
  const [sectors, setSectors] = useState<SectorDraft[]>(() =>
    hall.sectors && hall.sectors.length > 0
      ? hall.sectors.map((s) => ({
          name: s.name,
          color: s.color,
          basePrice: s.basePrice,
        }))
      : [
          { name: 'Platea Gold', color: '#ca8a04', basePrice: 4500 },
          { name: 'Platea', color: '#be123c', basePrice: 3200 },
          { name: 'Galleria', color: '#0284c7', basePrice: 2000 },
        ]
  );

  const [seats, setSeats] = useState<SeatDraft[]>(() => {
    if (hall.seats && hall.seats.length > 0) {
      const sectorById = new Map((hall.sectors || []).map((s) => [s.id, s.name]));
      return hall.seats.map((s) => ({
        rowLabel: s.rowLabel,
        seatNumber: s.seatNumber,
        gridX: s.gridX,
        gridY: s.gridY,
        sectorName: sectorById.get(s.sectorId) || 'Platea',
        isAccessible: s.isAccessible,
        isAdminReserved: s.isAdminReserved,
      }));
    }
    const generated: SeatDraft[] = [];
    for (let r = 0; r < (hall.rowsCount || 6); r++) {
      for (let c = 0; c < (hall.colsCount || 10); c++) {
        generated.push({
          rowLabel: rowIndexToLabel(r),
          seatNumber: String(c + 1),
          gridX: c,
          gridY: r,
          sectorName: r < 2 ? 'Platea Gold' : r < 4 ? 'Platea' : 'Galleria',
          isAccessible: r === 0 && (c === 0 || c === (hall.colsCount || 10) - 1),
          isAdminReserved: false,
        });
      }
    }
    return generated;
  });

  const [brushMode, setBrushMode] = useState<
    'SECTOR' | 'ACCESSIBLE' | 'ADMIN_RESERVED'
  >('SECTOR');
  const [activeSectorName, setActiveSectorName] = useState(sectors[0]?.name || 'Platea');
  const [newSectorName, setNewSectorName] = useState('');
  const [newSectorColor, setNewSectorColor] = useState('#7c3aed');
  const [newSectorEuro, setNewSectorEuro] = useState('25');
  const [saving, setSaving] = useState(false);

  const regenerateGrid = (rCount: number, cCount: number) => {
    const defaultSector = sectors[0]?.name || 'Platea';
    const next: SeatDraft[] = [];
    for (let r = 0; r < rCount; r++) {
      for (let c = 0; c < cCount; c++) {
        const existing = seats.find((s) => s.gridY === r && s.gridX === c);
        next.push(
          existing || {
            rowLabel: rowIndexToLabel(r),
            seatNumber: String(c + 1),
            gridX: c,
            gridY: r,
            sectorName: defaultSector,
            isAccessible: false,
            isAdminReserved: false,
          }
        );
      }
    }
    setRowsCount(rCount);
    setColsCount(cCount);
    setSeats(next);
  };

  const applyBrushToSeat = (gridX: number, gridY: number) => {
    setSeats((prev) =>
      prev.map((s) => {
        if (s.gridX !== gridX || s.gridY !== gridY) return s;
        if (brushMode === 'SECTOR') {
          return { ...s, sectorName: activeSectorName };
        }
        if (brushMode === 'ACCESSIBLE') {
          return { ...s, isAccessible: !s.isAccessible };
        }
        return { ...s, isAdminReserved: !s.isAdminReserved };
      })
    );
  };

  const applySectorToRow = (rowIdx: number) => {
    setSeats((prev) =>
      prev.map((s) => (s.gridY === rowIdx ? { ...s, sectorName: activeSectorName } : s))
    );
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMapImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const addSector = () => {
    if (!newSectorName.trim()) return;
    const cents = Math.round(Number(newSectorEuro || '20') * 100);
    setSectors((prev) => [
      ...prev,
      { name: newSectorName.trim(), color: newSectorColor, basePrice: cents },
    ]);
    setActiveSectorName(newSectorName.trim());
    setNewSectorName('');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        rowsCount,
        colsCount,
        mapImageUrl: mapImageUrl.trim() || null,
        sectors,
        seats,
      });
    } finally {
      setSaving(false);
    }
  };

  const sectorColors = new Map(sectors.map((s) => [s.name, s.color]));

  return (
    <div className="space-y-5">
      <div className="grid gap-4 rounded-xl border border-ivory-200 bg-ivory-50 p-4 md:grid-cols-3">
        <Input
          label="File (Righe)"
          type="number"
          min={1}
          max={26}
          value={rowsCount}
          onChange={(e) => regenerateGrid(Number(e.target.value) || 1, colsCount)}
        />
        <Input
          label="Posti per fila (Colonne)"
          type="number"
          min={1}
          max={30}
          value={colsCount}
          onChange={(e) => regenerateGrid(rowsCount, Number(e.target.value) || 1)}
        />
        <div className="flex flex-col gap-1">
          <Input
            label="URL Immagine Complessiva Sala"
            value={mapImageUrl}
            placeholder="https://... oppure carica file"
            onChange={(e) => setMapImageUrl(e.target.value)}
          />
          <label className="mt-1 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-velvet-700 hover:underline">
            <Upload className="h-3.5 w-3.5" />
            Carica immagine sala dal PC
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handleImageUpload}
            />
          </label>
        </div>
      </div>

      {/* Gestione Settori */}
      <div className="rounded-xl border border-ivory-200 bg-white p-4 space-y-3">
        <p className="text-sm font-bold text-velvet-900">Settori e Fasce Prezzo Base</p>
        <div className="flex flex-wrap gap-2">
          {sectors.map((sec, idx) => (
            <div
              key={sec.name}
              className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs ${
                activeSectorName === sec.name && brushMode === 'SECTOR'
                  ? 'border-velvet-700 bg-velvet-50'
                  : 'border-slate-200'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setBrushMode('SECTOR');
                  setActiveSectorName(sec.name);
                }}
                className="flex items-center gap-1.5 font-semibold"
              >
                <span
                  className="h-3.5 w-3.5 rounded-full"
                  style={{ backgroundColor: sec.color }}
                />
                {sec.name}
              </button>
              <input
                type="number"
                aria-label={`Prezzo ${sec.name} in euro`}
                value={(sec.basePrice / 100).toFixed(0)}
                onChange={(e) => {
                  const val = Math.round(Number(e.target.value || 0) * 100);
                  setSectors((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, basePrice: val } : item))
                  );
                }}
                className="w-16 rounded border border-slate-300 px-1.5 py-0.5 text-xs"
              />
              <span>€</span>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-2 pt-2 border-t border-ivory-200">
          <Input
            label="Nuovo settore"
            value={newSectorName}
            onChange={(e) => setNewSectorName(e.target.value)}
            placeholder="Es. Palco Reale"
          />
          <Input
            label="Prezzo €"
            type="number"
            value={newSectorEuro}
            onChange={(e) => setNewSectorEuro(e.target.value)}
            className="w-24"
          />
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-slate-700">Colore</label>
            <input
              type="color"
              value={newSectorColor}
              onChange={(e) => setNewSectorColor(e.target.value)}
              className="h-9 w-12 cursor-pointer rounded border border-slate-300"
            />
          </div>
          <Button type="button" variant="outline" size="sm" onClick={addSector}>
            <Plus className="h-4 w-4" /> Aggiungi settore
          </Button>
        </div>
      </div>

      {/* Strumento pennello */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold uppercase text-slate-500">Modalità click posto:</span>
        <Button
          type="button"
          size="sm"
          variant={brushMode === 'SECTOR' ? 'primary' : 'outline'}
          onClick={() => setBrushMode('SECTOR')}
        >
          Assegna settore ({activeSectorName})
        </Button>
        <Button
          type="button"
          size="sm"
          variant={brushMode === 'ACCESSIBLE' ? 'primary' : 'outline'}
          onClick={() => setBrushMode('ACCESSIBLE')}
        >
          <Accessibility className="h-4 w-4" /> Toggle Posto Disabile
        </Button>
        <Button
          type="button"
          size="sm"
          variant={brushMode === 'ADMIN_RESERVED' ? 'danger' : 'outline'}
          onClick={() => setBrushMode('ADMIN_RESERVED')}
        >
          <Ban className="h-4 w-4" /> Toggle Riservato Admin (Occupato)
        </Button>
      </div>

      {/* Griglia editor */}
      <div className="overflow-x-auto rounded-xl bg-slate-950 p-4">
        <div className="mx-auto flex w-max flex-col gap-1.5">
          {Array.from({ length: rowsCount }, (_, r) => (
            <div key={r} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => applySectorToRow(r)}
                title="Applica settore attivo a tutta la fila"
                className="w-10 rounded bg-slate-800 px-1.5 py-1 text-[11px] font-bold text-gold-300 hover:bg-slate-700"
              >
                {rowIndexToLabel(r)}
              </button>
              <div className="flex gap-1">
                {Array.from({ length: colsCount }, (_, c) => {
                  const seat = seats.find((s) => s.gridY === r && s.gridX === c);
                  if (!seat) return null;
                  const color = sectorColors.get(seat.sectorName) || '#be123c';
                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => applyBrushToSeat(c, r)}
                      title={`${seat.rowLabel}${seat.seatNumber} · ${seat.sectorName}${
                        seat.isAccessible ? ' · Disabile' : ''
                      }${seat.isAdminReserved ? ' · Riservato Admin' : ''}`}
                      style={{
                        borderColor: seat.isAdminReserved ? '#ef4444' : color,
                      }}
                      className={`flex h-8 w-8 items-center justify-center rounded border-2 text-[10px] font-bold ${
                        seat.isAdminReserved
                          ? 'bg-red-950 text-red-200 line-through'
                          : 'bg-slate-900 text-white'
                      }`}
                    >
                      {seat.isAccessible ? '♿' : seat.seatNumber}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="button" onClick={handleSave} isLoading={saving}>
          <Save className="h-4 w-4" /> Salva Mappa e Settori
        </Button>
      </div>
    </div>
  );
};
