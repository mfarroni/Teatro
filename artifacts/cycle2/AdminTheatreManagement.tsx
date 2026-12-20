// Frontend React component for admin theatre management
import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { deleteTheatre, recreateTheatre, fetchTeatres } from '../api/theatreApi';

export const AdminTheatreManagement: React.FC = () => {
  const { data: theatres = [], isLoading } = useQuery(['teatres'], fetchTeatres);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [recreatingId, setRecreatingId] = useState<number | null>(null);
  const deleteMut = useMutation(deleteTheatre, {
    onSuccess: () => {
      // refetch list
      // queryClient.invalidateQueries(['teatres']);
    },
  });
  const recreateMut = useMutation(recreateTheatre, {
    onSuccess: (newTheatre) => {
      // add new theatre to list or refetch
    },
  });

  if (isLoading) return <p>Loading...</p>;

  return (
    <div>
      <h2>Gestione Teatri</h2>
      <ul>
        {teatres.map((t) => (
          <li key={t.id}>
            {t.nome} ({t.citta})
            {!t.deleted_at && (
              <>
                <button
                  onClick={() => setDeletingId(t.id)}
                  disabled={deleteMut.isLoading}
                >
                  Elimina
                </button>
                {deletingId === t.id && (
                  <>
                    <p>Confermare eliminazione?</p>
                    <button onClick={() => deleteMut.mutate(t.id)}>
                      Sì
                    </button>
                    <button onClick={() => setDeletingId(null)}>
                      No
                    </button>
                  </>
                )}
                <button
                  onClick={() => setRecreatingId(t.id)}
                  disabled={recreateMut.isLoading}
                >
                  Ricrea piantina
                </button>
                {recreatingId === t.id && (
                  <>
                    <p>Ricreare la stessa piantina?</p>
                    <button onClick={() => recreateMut.mutate({ originalId: t.id })}>
                      Sì
                    </button>
                    <button onClick={() => setRecreatingId(null)}>
                      No
                    </button>
                  </>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};