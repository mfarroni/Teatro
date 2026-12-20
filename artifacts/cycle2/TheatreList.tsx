// Frontend component for spectator: list of available theatres and booking history
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchAvailableTeatres, fetchUserBookings } from '../api/theatreApi';

export const TheatreList: React.FC = () => {
  const { data: teatres = [], isLoading } = useQuery(['availableTeatres'], fetchAvailableTeatres);
  const { data: bookings = [], isLoading: loadingBookings } = useQuery(['userBookings'], fetchUserBookings);

  if (isLoading) return <p>Loading theatres...</p>;

  return (
    <div>
      <h2>Teatri disponibili</h2>
      <ul>
        {teatres.map((t) => (
          <li key={t.id}>
            {t.nome} - {t.citta}
            {/* Assuming theatre object includes posti info for booking */}
          </li>
        ))}
      </ul>

      <h2>Le mie prenotazioni</h2>
      {loadingBookings ? <p>Loading...</p> : (
        <ul>
          {bookings.map((b) => (
            <li key={b.id}>
              Spettacolo: {b.show.title} • Data: {b.show.date}
              {/* Show seats info */}
              Posti: {b.seats.map((s) => `${s.fila}-${s.numero}`).join(', ')}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};