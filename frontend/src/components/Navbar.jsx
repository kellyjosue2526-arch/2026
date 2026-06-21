import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-[1000]">
      <nav className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="font-bold text-brand-700 text-lg">
          🔎 Lost&amp;Found
        </Link>

        <div className="flex items-center gap-4 text-sm">
          <Link to="/map" className="hover:text-brand-600">Mapa</Link>
          {user && (
            <>
              <Link to="/matches" className="hover:text-brand-600">Coincidencias</Link>
              <Link to="/lost/new" className="hover:text-brand-600">Perdí algo</Link>
              <Link to="/found/new" className="hover:text-brand-600">Encontré algo</Link>
              <Link to="/account" className="hover:text-brand-600">Cuenta</Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 text-sm">
          {user ? (
            <>
              <span className="text-slate-500 hidden sm:inline">Hola, {user.name}</span>
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 transition"
              >
                Salir
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="px-3 py-1.5 rounded-md hover:bg-slate-100">
                Entrar
              </Link>
              <Link
                to="/register"
                className="px-3 py-1.5 rounded-md bg-brand-600 text-white hover:bg-brand-700"
              >
                Crear cuenta
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
