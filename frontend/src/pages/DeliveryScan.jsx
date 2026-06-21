import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import api from '../api/client';

// El parametro :id de la ruta es solo informativo/contextual; el backend
// confirma la entrega a partir del qr_token leido por la camara, no del id.
export default function DeliveryScan() {
  const { id } = useParams();
  const scannerRef = useRef(null);
  const containerId = 'qr-reader';

  const [status, setStatus] = useState('scanning'); // scanning | confirming | success | error
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    const qr = new Html5Qrcode(containerId);
    scannerRef.current = qr;

    qr.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: 240 },
      async (decodedText) => {
        if (status !== 'scanning') return;
        await handleDecoded(decodedText);
      },
      () => {} // errores de frame individuales, se ignoran
    ).catch(() => setError('No se pudo acceder a la cámara. Revisa los permisos del navegador.'));

    return () => {
      qr.stop().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleDecoded(qrToken) {
    setStatus('confirming');
    scannerRef.current?.stop().catch(() => {});

    let lat, lng;
    try {
      const pos = await new Promise((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 })
      );
      lat = pos.coords.latitude;
      lng = pos.coords.longitude;
    } catch {
      // si el usuario no concede geolocalizacion, confirmamos igualmente sin ubicacion
    }

    try {
      const { data } = await api.post('/api/deliveries/scan', { qrToken, lat, lng });
      setResult(data.delivery);
      setStatus('success');
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo confirmar la entrega.');
      setStatus('error');
    }
  }

  return (
    <div className="max-w-sm mx-auto mt-10 text-center bg-white p-6 rounded-xl shadow-sm border border-slate-100">
      <h1 className="font-bold text-lg mb-1">Escanea el código de retiro</h1>
      <p className="text-xs text-slate-400 mb-4">
        Apunta la cámara al QR que te muestre la otra persona.
      </p>

      {status === 'scanning' && <div id={containerId} className="rounded-lg overflow-hidden" />}

      {status === 'confirming' && <p className="text-sm text-slate-500">Confirmando entrega...</p>}

      {status === 'success' && (
        <div>
          <p className="text-4xl mb-2">✅</p>
          <p className="text-sm text-emerald-700 font-medium">¡Entrega confirmada con éxito!</p>
          {result && (
            <p className="text-xs text-slate-400 mt-2">
              {new Date(result.deliveryTime).toLocaleString()}
            </p>
          )}
        </div>
      )}

      {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded mt-3">{error}</p>}
    </div>
  );
}
