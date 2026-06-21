import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import api from '../api/client';

export default function DeliveryShowQR() {
  const { id } = useParams();
  const [delivery, setDelivery] = useState(null);
  const [error, setError] = useState('');

  function load() {
    api
      .get(`/api/deliveries/${id}`)
      .then(({ data }) => setDelivery(data.delivery))
      .catch((err) => setError(err.response?.data?.error || 'No se pudo cargar la entrega.'));
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 4000); // detecta cuando la otra persona escanea
    return () => clearInterval(interval);
  }, [id]);

  if (error) return <p className="text-center mt-10 text-red-600">{error}</p>;
  if (!delivery) return <p className="text-center mt-10 text-slate-400">Cargando...</p>;

  if (delivery.confirmed) {
    return (
      <div className="max-w-sm mx-auto mt-12 text-center bg-white p-6 rounded-xl shadow-sm border border-slate-100">
        <p className="text-4xl mb-2">✅</p>
        <h1 className="font-bold text-lg">¡Entrega confirmada!</h1>
        <p className="text-sm text-slate-500 mt-2">
          La otra persona escaneó el código correctamente el{' '}
          {new Date(delivery.deliveryTime).toLocaleString()}.
        </p>
      </div>
    );
  }

  const expired = new Date(delivery.qrExpiresAt).getTime() < Date.now();

  return (
    <div className="max-w-sm mx-auto mt-10 text-center bg-white p-6 rounded-xl shadow-sm border border-slate-100">
      <h1 className="font-bold text-lg mb-1">Muestra este código para retirar tu objeto</h1>
      <p className="text-xs text-slate-400 mb-4">
        Válido hasta {new Date(delivery.qrExpiresAt).toLocaleString()}
      </p>

      {expired ? (
        <p className="text-sm text-red-600">Este código ha expirado. Pide que genere uno nuevo en el chat.</p>
      ) : (
        <div className="flex justify-center">
          <QRCodeCanvas value={delivery.qrToken} size={220} />
        </div>
      )}

      <p className="text-xs text-slate-400 mt-4">
        Esta pantalla se actualizará automáticamente cuando se confirme la entrega.
      </p>
    </div>
  );
}
