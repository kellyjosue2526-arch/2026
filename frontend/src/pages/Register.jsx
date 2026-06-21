import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const countryOptions = [
  { country: 'España', code: '+34' },
  { country: 'Francia', code: '+33' },
  { country: 'Estados Unidos', code: '+1' },
  { country: 'México', code: '+52' },
  { country: 'Argentina', code: '+54' },
  { country: 'Colombia', code: '+57' },
  { country: 'Chile', code: '+56' },
  { country: 'Perú', code: '+51' },
  { country: 'Venezuela', code: '+58' },
  { country: 'Ecuador', code: '+593' },
];

const defaultCountry = countryOptions[0];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    phoneCountry: defaultCountry.country,
    phoneCode: defaultCountry.code,
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function updateCountry(country) {
    const selected = countryOptions.find((option) => option.country === country) || defaultCountry;
    setForm({ ...form, phoneCountry: selected.country, phoneCode: selected.code });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setLoading(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo crear la cuenta.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto mt-12 bg-white p-6 rounded-xl shadow-sm border border-slate-100">
      <h1 className="text-xl font-bold mb-4">Crear cuenta</h1>

      {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded mb-3">{error}</p>}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            placeholder="Nombre"
            required
            className="border border-slate-300 rounded-md px-3 py-2 text-sm"
            value={form.firstName}
            onChange={(e) => setForm({ ...form, firstName: e.target.value })}
          />
          <input
            type="text"
            placeholder="Apellido"
            required
            className="border border-slate-300 rounded-md px-3 py-2 text-sm"
            value={form.lastName}
            onChange={(e) => setForm({ ...form, lastName: e.target.value })}
          />
        </div>
        <input
          type="email"
          placeholder="Correo electrónico"
          required
          className="border border-slate-300 rounded-md px-3 py-2 text-sm"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <select
          required
          className="border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
          value={form.phoneCountry}
          onChange={(e) => updateCountry(e.target.value)}
        >
          {countryOptions.map((option) => (
            <option key={option.country} value={option.country}>
              {option.country} ({option.code})
            </option>
          ))}
        </select>
        <div className="flex">
          <span className="inline-flex items-center px-3 py-2 text-sm text-slate-600 bg-slate-50 border border-r-0 border-slate-300 rounded-l-md min-w-16">
            {form.phoneCode}
          </span>
          <input
            type="tel"
            placeholder="Teléfono"
            required
            className="border border-slate-300 rounded-r-md px-3 py-2 text-sm w-full"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>
        <input
          type="password"
          placeholder="Contraseña (mín. 6 caracteres)"
          required
          minLength={6}
          className="border border-slate-300 rounded-md px-3 py-2 text-sm"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <input
          type="password"
          placeholder="Confirmar contraseña"
          required
          minLength={6}
          className="border border-slate-300 rounded-md px-3 py-2 text-sm"
          value={form.confirmPassword}
          onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
        />
        <button
          disabled={loading}
          className="bg-brand-600 hover:bg-brand-700 text-white rounded-md py-2 text-sm font-medium disabled:opacity-50"
        >
          {loading ? 'Creando...' : 'Crear cuenta'}
        </button>
      </form>

      <p className="text-sm text-slate-500 mt-4">
        ¿Ya tienes cuenta?{' '}
        <Link to="/login" className="text-brand-600 hover:underline">
          Inicia sesión
        </Link>
      </p>
    </div>
  );
}
