import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const languages = [
  { value: 'es', label: 'Español' },
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'Français' },
  { value: 'pt', label: 'Português' },
];

function ItemRow({ item }) {
  const report = item.lostReport || item.foundReport;
  const lat = report?.approxLocationLat ?? report?.foundLocationLat;
  const lng = report?.approxLocationLng ?? report?.foundLocationLng;

  return (
    <li className="border border-slate-200 rounded-md p-3 bg-white">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link to={`/items/${item.id}`} className="font-medium text-brand-700 hover:underline">
            {item.title}
          </Link>
          <p className="text-xs text-slate-500 capitalize">
            {item.category} · {item.status}
          </p>
          {lat !== undefined && lng !== undefined && (
            <p className="text-xs text-slate-500">
              {Number(lat).toFixed(5)}, {Number(lng).toFixed(5)}
            </p>
          )}
        </div>
        <span className="text-xs text-slate-400 whitespace-nowrap">
          {new Date(item.createdAt).toLocaleDateString()}
        </span>
      </div>
    </li>
  );
}

export default function AccountSettings() {
  const { user, setSessionUser } = useAuth();
  const [account, setAccount] = useState(null);
  const [language, setLanguage] = useState(user?.preferredLanguage || 'es');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/api/account')
      .then(({ data }) => {
        setAccount(data);
        setLanguage(data.user.preferredLanguage || 'es');
      })
      .catch(() => setError('No se pudo cargar la configuración de cuenta.'))
      .finally(() => setLoading(false));
  }, []);

  async function saveLanguage(e) {
    e.preventDefault();
    setMessage('');
    setError('');

    try {
      const { data } = await api.patch('/api/account/settings', { preferredLanguage: language });
      setSessionUser(data.user);
      setAccount((current) => ({ ...current, user: data.user }));
      setMessage('Preferencia guardada.');
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar el idioma.');
    }
  }

  if (loading) return <p className="text-center mt-12 text-sm text-slate-500">Cargando cuenta...</p>;

  return (
    <div className="max-w-5xl mx-auto mt-6 px-4">
      <div className="flex flex-col gap-1 mb-5">
        <h1 className="font-bold text-xl">Configuración de cuenta</h1>
        <p className="text-sm text-slate-500">{account?.user.name} · {account?.user.email}</p>
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded mb-3">{error}</p>}
      {message && <p className="text-sm text-emerald-700 bg-emerald-50 p-2 rounded mb-3">{message}</p>}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-5">
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs text-slate-500">Puntuación</p>
          <p className="text-2xl font-bold">{account?.metrics.score}/5</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs text-slate-500">Publicaciones</p>
          <p className="text-2xl font-bold">{account?.metrics.publicationsCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs text-slate-500">Entregados</p>
          <p className="text-2xl font-bold">{account?.metrics.deliveredCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs text-slate-500">Reclamados</p>
          <p className="text-2xl font-bold">{account?.metrics.claimedCount}</p>
        </div>
      </div>

      <form onSubmit={saveLanguage} className="bg-white border border-slate-200 rounded-md p-4 mb-5 flex flex-col sm:flex-row gap-3 sm:items-end">
        <label className="text-sm text-slate-600 flex-1">
          Idioma de preferencia
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="border border-slate-300 rounded-md px-3 py-2 text-sm w-full mt-1 bg-white"
          >
            {languages.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        <button className="bg-brand-600 hover:bg-brand-700 text-white rounded-md px-4 py-2 text-sm font-medium">
          Guardar
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section>
          <h2 className="font-semibold mb-2">Mis publicaciones</h2>
          <ul className="space-y-2">
            {account?.publications.map((item) => <ItemRow key={item.id} item={item} />)}
            {account?.publications.length === 0 && <li className="text-sm text-slate-500">Aún no has publicado objetos.</li>}
          </ul>
        </section>

        <section>
          <h2 className="font-semibold mb-2">Objetos reclamados</h2>
          <ul className="space-y-2">
            {account?.claimedObjects.map(({ delivery, item }) => <ItemRow key={delivery.id} item={item} />)}
            {account?.claimedObjects.length === 0 && <li className="text-sm text-slate-500">Aún no tienes objetos reclamados.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
