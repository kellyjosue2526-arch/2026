import React, { useEffect, useRef, useState } from 'react';
import { readImageMetadata } from '../utils/exif';

export default function ImageCaptureInput({ value, onChange, onLocationFound }) {
  const galleryInputRef = useRef(null);
  const videoRef = useRef(null);
  const [metadata, setMetadata] = useState(null);
  const [metadataError, setMetadataError] = useState('');
  const [cameraStream, setCameraStream] = useState(null);
  const [cameraError, setCameraError] = useState('');

  useEffect(() => {
    if (videoRef.current && cameraStream) {
      videoRef.current.srcObject = cameraStream;
    }

    return () => {
      cameraStream?.getTracks().forEach((track) => track.stop());
    };
  }, [cameraStream]);

  async function handleFile(file) {
    onChange(file || null);
    setMetadata(null);
    setMetadataError('');

    if (!file) return;

    try {
      const info = await readImageMetadata(file);
      setMetadata(info);
    } catch (err) {
      setMetadataError('No se pudieron leer los datos de la imagen.');
    }
  }

  async function startCamera() {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Tu navegador no permite tomar fotos desde la cámara.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      setCameraStream(stream);
    } catch (err) {
      setCameraError('No se pudo abrir la cámara. Revisa los permisos del navegador.');
    }
  }

  function stopCamera() {
    cameraStream?.getTracks().forEach((track) => track.stop());
    setCameraStream(null);
  }

  async function capturePhoto() {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `foto-${Date.now()}.jpg`, { type: 'image/jpeg' });
      await handleFile(file);
      stopCamera();
    }, 'image/jpeg', 0.9);
  }

  return (
    <div className="border border-slate-200 rounded-md p-3">
      <div className="flex flex-col sm:flex-row gap-2">
        <button
          type="button"
          onClick={() => galleryInputRef.current?.click()}
          className="px-3 py-2 rounded-md bg-slate-100 hover:bg-slate-200 text-sm"
        >
          Elegir archivo
        </button>
        <button
          type="button"
          onClick={startCamera}
          className="px-3 py-2 rounded-md bg-slate-100 hover:bg-slate-200 text-sm"
        >
          Tomar fotografía
        </button>
      </div>

      <input
        ref={galleryInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {cameraStream && (
        <div className="mt-3 rounded-md overflow-hidden border border-slate-200 bg-slate-950">
          <video ref={videoRef} autoPlay playsInline muted className="w-full max-h-72 object-cover" />
          <div className="flex gap-2 bg-white p-2">
            <button
              type="button"
              onClick={capturePhoto}
              className="px-3 py-2 rounded-md bg-brand-600 hover:bg-brand-700 text-white text-sm"
            >
              Usar foto
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="px-3 py-2 rounded-md bg-slate-100 hover:bg-slate-200 text-sm"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {value && <p className="text-xs text-slate-500 mt-2">{value.name}</p>}
      {metadata?.hasExif && (
        <p className="text-xs text-slate-500 mt-2">
          Foto: {metadata.deviceType}
          {metadata.cameraModel ? ` · ${metadata.cameraModel}` : ''}
          {metadata.location ? ' · ubicación detectada' : ' · sin GPS embebido'}
        </p>
      )}
      {metadata?.location && (
        <div className="mt-2 flex flex-col sm:flex-row sm:items-center gap-2">
          <span className="text-xs text-slate-500">
            GPS de la foto: {metadata.location.lat.toFixed(5)}, {metadata.location.lng.toFixed(5)}
          </span>
          <button
            type="button"
            onClick={() => onLocationFound(metadata.location)}
            className="text-xs text-brand-600 hover:underline text-left"
          >
            Usar esta ubicación
          </button>
        </div>
      )}
      {metadata && !metadata.hasExif && (
        <p className="text-xs text-slate-500 mt-2">La imagen no incluye metadatos EXIF legibles.</p>
      )}
      {metadataError && <p className="text-xs text-red-600 mt-2">{metadataError}</p>}
      {cameraError && <p className="text-xs text-red-600 mt-2">{cameraError}</p>}
    </div>
  );
}
