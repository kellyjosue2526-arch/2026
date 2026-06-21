import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import ImageCaptureInput from '../components/ImageCaptureInput';
import LocationPicker from '../components/LocationPicker';

const CATEGORIES = ['llaves', 'móvil', 'cartera', 'mascota', 'documentos', 'otro'];

export default function LostNew() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', description: '', category: CATEGORIES[0], approxDate: '' });
  const [location, setLocation] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function useMyLocation() {
    setError('');
    if (!navigator.geolocation) {
      setError('Tu navegador no permite geolocalización. Selecciona la zona en el mapa.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setError('No se pudo obtener tu ubicación. Revisa permisos del navegador o selecciónala en el mapa.'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }

  async function uploadImageIfAny() {
    if (!imageFile) return null;
    const fd = new FormData();
    fd.append('image', imageFile);
    const { data } = await api.post('/api/upload', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.imageUrl;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!location) {
      setError('Selecciona la zona donde crees que lo perdiste (clic en el mapa).');
      return;
    }

    setLoading(true);
    try {
      const imageUrl = await uploadImageIfAny();
      const { data } = await api.post('/api/items/lost', {
        ...form,
        lat: location.lat,
        lng: location.lng,
        imageUrl,
      });
      navigate(`/items/${data.item.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo publicar el objeto perdido.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto mt-8 bg-white p-6 rounded-xl shadow-sm border border-slate-100">
      <h1 className="text-xl font-bold mb-4">😢 Reportar objeto perdido</h1>

      {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded mb-3">{error}</p>}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <input
          placeholder="Título (ej: Llaves con llavero rojo)"
          required
          className="border border-slate-300 rounded-md px-3 py-2 text-sm"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <textarea
          placeholder="Descripción detallada"
          required
          rows={3}
          className="border border-slate-300 rounded-md px-3 py-2 text-sm"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <select
          className="border border-slate-300 rounded-md px-3 py-2 text-sm"
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <label className="text-sm text-slate-600">
          Fecha aproximada en que lo perdiste
          <input
            type="date"
            required
            className="border border-slate-300 rounded-md px-3 py-2 text-sm w-full mt-1"
            value={form.approxDate}
            onChange={(e) => setForm({ ...form, approxDate: e.target.value })}
          />
        </label>

        <label className="text-sm text-slate-600">
          Imagen (opcional)
          <ImageCaptureInput
            value={imageFile}
            onChange={setImageFile}
            onLocationFound={setLocation}
          />
        </label>

        <div className="flex items-center justify-between mt-2">
          <span className="text-sm text-slate-600">Zona donde lo perdiste</span>
          <button type="button" onClick={useMyLocation} className="text-xs text-brand-600 hover:underline">
            Usar mi ubicación actual
          </button>
        </div>
        <LocationPicker value={location} onChange={setLocation} />
        {location && (
          <p className="text-xs text-slate-500">
            Ubicación seleccionada: {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
          </p>
        )}

        <button
          disabled={loading}
          className="bg-brand-600 hover:bg-brand-700 text-white rounded-md py-2 text-sm font-medium disabled:opacity-50 mt-2"
        >
          {loading ? 'Publicando...' : 'Publicar objeto perdido'}
        </button>
      </form>
    </div>
  );
}
