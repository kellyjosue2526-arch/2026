import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/client';

const STATUS_LABELS = {
  lost: 'Perdido',
  found: 'Encontrado',
  matched: 'En coincidencia',
  delivered: 'Entregado',
};

export default function ItemDetail() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/api/items/${id}`)
      .then(({ data }) => setItem(data.item))
      .catch(() => setError('No se pudo cargar el objeto.'));
  }, [id]);

  if (error) return <p className="text-center mt-10 text-red-600">{error}</p>;
  if (!item) return <p className="text-center mt-10 text-slate-400">Cargando...</p>;

  const report = item.lostReport || item.foundReport;

  return (
    <div className="max-w-xl mx-auto mt-8 bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="h-56 bg-slate-100 flex items-center justify-center">
        {item.imageUrl ? (
          <img
            src={item.imageUrl.startsWith('http') ? item.imageUrl : `${import.meta.env.VITE_API_URL}${item.imageUrl}`}
            alt={item.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-6xl">📦</span>
        )}
      </div>
      <div className="p-5">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">{item.title}</h1>
          <span className="text-xs px-2 py-1 rounded-full bg-slate-100 text-slate-600">
            {STATUS_LABELS[item.status]}
          </span>
        </div>
        <p className="text-xs text-slate-400 capitalize mt-1">{item.category}</p>
        <p className="text-sm text-slate-700 mt-3">{item.description}</p>

        {report && (
          <p className="text-xs text-slate-400 mt-4">
            Publicado por {item.creator?.name} ·{' '}
            {new Date(report.approxDate || report.foundDate).toLocaleDateString()}
          </p>
        )}

        <Link to="/matches" className="inline-block mt-5 text-sm text-brand-600 hover:underline">
          Ver mis coincidencias →
        </Link>
      </div>
    </div>
  );
}
