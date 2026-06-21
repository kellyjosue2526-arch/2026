import React from 'react';
import { Link } from 'react-router-dom';

const STATUS_LABELS = {
  lost: { text: 'Perdido', cls: 'bg-red-100 text-red-700' },
  found: { text: 'Encontrado', cls: 'bg-emerald-100 text-emerald-700' },
  matched: { text: 'En coincidencia', cls: 'bg-amber-100 text-amber-700' },
  delivered: { text: 'Entregado', cls: 'bg-slate-200 text-slate-600' },
};

export default function ItemCard({ item }) {
  const status = STATUS_LABELS[item.status] || STATUS_LABELS.lost;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden flex flex-col">
      <div className="h-36 bg-slate-100 flex items-center justify-center overflow-hidden">
        {item.imageUrl ? (
          <img
            src={item.imageUrl.startsWith('http') ? item.imageUrl : `${import.meta.env.VITE_API_URL}${item.imageUrl}`}
            alt={item.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-4xl">📦</span>
        )}
      </div>
      <div className="p-3 flex-1 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold text-slate-800 truncate">{item.title}</h3>
          <span className={`text-xs px-2 py-0.5 rounded-full whitespace-nowrap ${status.cls}`}>
            {status.text}
          </span>
        </div>
        <p className="text-xs text-slate-400 capitalize">{item.category}</p>
        <p className="text-sm text-slate-600 line-clamp-2">{item.description}</p>
        <Link
          to={`/items/${item.id}`}
          className="mt-auto text-sm text-brand-600 hover:underline pt-2"
        >
          Ver detalles →
        </Link>
      </div>
    </div>
  );
}
