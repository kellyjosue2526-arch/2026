import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router-dom';
import api from '../api/client';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const lostIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  className: 'hue-rotate-[300deg]', // pista visual; el color real distingue por color de Tailwind en el popup
});

const CATEGORIES = ['llaves', 'móvil', 'cartera', 'mascota', 'documentos', 'otro'];

function FitMarkers({ markers }) {
  const map = useMap();

  useEffect(() => {
    setTimeout(() => map.invalidateSize(), 0);

    if (markers.length === 1) {
      map.setView([markers[0].lat, markers[0].lng], 14);
      return;
    }

    if (markers.length > 1) {
      const bounds = L.latLngBounds(markers.map(({ lat, lng }) => [lat, lng]));
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
    }
  }, [map, markers]);

  return null;
}

export default function MapPage() {
  const [items, setItems] = useState([]);
  const [category, setCategory] = useState('');
  const [type, setType] = useState(''); // '', 'lost', 'found'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = {};
    if (category) params.category = category;
    if (type) params.status = type;

    setLoading(true);
    setError('');
    api
      .get('/api/items', { params })
      .then(({ data }) => setItems(data.items))
      .catch(() => setError('No se pudieron cargar los objetos del mapa.'))
      .finally(() => setLoading(false));
  }, [category, type]);

  const markers = useMemo(() => {
    return items
      .map((item) => {
        const report = item.lostReport || item.foundReport;
        if (!report) return null;
        const lat = report.approxLocationLat ?? report.foundLocationLat;
        const lng = report.approxLocationLng ?? report.foundLocationLng;
        if (lat === undefined || lng === undefined) return null;
        return { item, lat, lng };
      })
      .filter(Boolean);
  }, [items]);

  return (
    <div className="max-w-5xl mx-auto mt-6 px-4">
      <div className="flex flex-wrap gap-3 mb-4 items-center">
        <h1 className="font-bold text-lg mr-auto">Mapa de objetos</h1>

        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="border border-slate-300 rounded-md px-3 py-1.5 text-sm"
        >
          <option value="">Todos los tipos</option>
          <option value="lost">Perdidos</option>
          <option value="found">Encontrados</option>
        </select>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="border border-slate-300 rounded-md px-3 py-1.5 text-sm"
        >
          <option value="">Todas las categorías</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="rounded-xl overflow-hidden border border-slate-200" style={{ height: 480 }}>
        <MapContainer center={[40.4168, -3.7038]} zoom={5} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitMarkers markers={markers} />
          {markers.map(({ item, lat, lng }) => (
            <Marker key={item.id} position={[lat, lng]} icon={item.status === 'lost' ? lostIcon : undefined}>
              <Popup>
                <div className="text-sm">
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-xs text-slate-500 capitalize">
                    {item.category} · {item.status === 'lost' ? 'Perdido' : 'Encontrado'}
                  </p>
                  <Link to={`/items/${item.id}`} className="text-brand-600 text-xs hover:underline">
                    Ver detalles
                  </Link>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded mt-2">{error}</p>}
      {loading && <p className="text-sm text-slate-400 mt-2">Cargando objetos...</p>}
      {!loading && markers.length === 0 && (
        <p className="text-sm text-slate-400 mt-2">No hay objetos para estos filtros.</p>
      )}
    </div>
  );
}
