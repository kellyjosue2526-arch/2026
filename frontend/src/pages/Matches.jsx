import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Matches() {
  const { user } = useAuth();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState('');

  function load() {
    setLoading(true);
    api
      .get('/api/matches')
      .then(({ data }) => setMatches(data.matches))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function handleAccept(matchId) {
    setActionError('');
    try {
      await api.post(`/api/matches/${matchId}/accept`);
      load();
    } catch (err) {
      setActionError(err.response?.data?.error || 'No se pudo aceptar el match.');
    }
  }

  async function handleReject(matchId) {
    setActionError('');
    try {
      await api.post(`/api/matches/${matchId}/reject`);
      load();
    } catch (err) {
      setActionError(err.response?.data?.error || 'No se pudo rechazar el match.');
    }
  }

  if (loading) return <p className="text-center mt-10 text-slate-400">Cargando coincidencias...</p>;

  return (
    <div className="max-w-2xl mx-auto mt-8 px-4">
      <h1 className="text-xl font-bold mb-4">Mis coincidencias</h1>

      {actionError && <p className="text-sm text-red-600 bg-red-50 p-2 rounded mb-3">{actionError}</p>}

      {matches.length === 0 && (
        <p className="text-sm text-slate-400">
          Todavía no hay coincidencias. Publica un objeto perdido o encontrado para empezar.
        </p>
      )}

      <div className="flex flex-col gap-3">
        {matches.map((m) => {
          const isLostOwner = m.lostReport.user.id === user.id;
          const myItem = isLostOwner ? m.lostReport.item : m.foundReport.item;
          const otherItem = isLostOwner ? m.foundReport.item : m.lostReport.item;
          const otherUser = isLostOwner ? m.foundReport.user : m.lostReport.user;

          return (
            <div key={m.id} className="bg-white rounded-xl border border-slate-100 shadow-sm p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-brand-600">
                  Compatibilidad: {Math.round(m.matchScore)}%
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 capitalize">
                  {m.status}
                </span>
              </div>

              <p className="text-sm mt-2">
                Tu objeto <strong>{myItem.title}</strong> podría coincidir con{' '}
                <strong>{otherItem.title}</strong> publicado por {otherUser.name}.
              </p>

              <div className="flex gap-2 mt-3">
                {m.status === 'pending' && (
                  <>
                    <button
                      onClick={() => handleAccept(m.id)}
                      className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                    >
                      Aceptar
                    </button>
                    <button
                      onClick={() => handleReject(m.id)}
                      className="px-3 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-xs font-medium"
                    >
                      Rechazar
                    </button>
                  </>
                )}

                {m.status === 'accepted' && m.chat && (
                  <Link
                    to={`/chat/${m.chat.id}`}
                    className="px-3 py-1.5 rounded-md bg-brand-600 hover:bg-brand-700 text-white text-xs font-medium"
                  >
                    Ver chat
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
