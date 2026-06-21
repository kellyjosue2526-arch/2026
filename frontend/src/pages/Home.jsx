import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="max-w-2xl mx-auto mt-12 text-center px-4">
      <h1 className="text-3xl font-bold text-slate-800 mb-3">
        Reúne objetos con sus dueños 🧭
      </h1>
      <p className="text-slate-500 mb-8">
        Publica lo que perdiste o lo que encontraste, te avisamos de posibles
        coincidencias, coordina la entrega por chat y confírmala con un
        código QR seguro.
      </p>

      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Link
          to={user ? '/lost/new' : '/login'}
          className="px-6 py-3 rounded-lg bg-red-500 hover:bg-red-600 text-white font-medium"
        >
          😢 Perdí algo
        </Link>
        <Link
          to={user ? '/found/new' : '/login'}
          className="px-6 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-medium"
        >
          🤲 Encontré algo
        </Link>
      </div>

      <div className="mt-10">
        <Link to="/map" className="text-brand-600 hover:underline text-sm">
          Ver mapa de objetos →
        </Link>
      </div>
    </div>
  );
}
