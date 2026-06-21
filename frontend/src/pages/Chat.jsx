import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Chat() {
  const { chatId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [messages, setMessages] = useState([]);
  const [match, setMatch] = useState(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [creatingDelivery, setCreatingDelivery] = useState(false);
  const bottomRef = useRef(null);

  function load() {
    api
      .get(`/api/chats/${chatId}/messages`)
      .then(({ data }) => {
        setMessages(data.messages);
        setMatch(data.match);
      })
      .catch(() => setError('No se pudo cargar el chat.'));
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 4000); // polling simple, sin websockets
    return () => clearInterval(interval);
  }, [chatId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend(e) {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await api.post(`/api/chats/${chatId}/messages`, { content: text });
      setText('');
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo enviar el mensaje.');
    }
  }

  // Determina el rol del usuario actual en este match: quien entrega (giver,
  // dueño del found_report) o quien recibe (receiver, dueño del lost_report).
  const isGiver = match && match.foundReport.userId === user.id;
  const isReceiver = match && match.lostReport.userId === user.id;

  async function handleGenerateQR() {
    setCreatingDelivery(true);
    setError('');
    try {
      const { data } = await api.post('/api/deliveries', { matchId: match.id });
      if (isReceiver) {
        navigate(`/deliveries/${data.delivery.id}/show-qr`);
      } else {
        navigate(`/deliveries/${data.delivery.id}/scan`);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo generar la entrega.');
    } finally {
      setCreatingDelivery(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto mt-6 px-4 flex flex-col h-[75vh]">
      <div className="flex items-center justify-between mb-3">
        <h1 className="font-bold text-lg">Chat de coordinación</h1>
        {match && match.status === 'accepted' && (
          <button
            onClick={handleGenerateQR}
            disabled={creatingDelivery}
            className="text-xs px-3 py-1.5 rounded-md bg-brand-600 hover:bg-brand-700 text-white font-medium disabled:opacity-50"
          >
            {creatingDelivery ? 'Generando...' : 'Generar QR de entrega'}
          </button>
        )}
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded mb-2">{error}</p>}

      <div className="flex-1 overflow-y-auto bg-white rounded-xl border border-slate-100 p-4 flex flex-col gap-2">
        {messages.map((m) => {
          const mine = m.sender.id === user.id;
          return (
            <div key={m.id} className={`max-w-[75%] ${mine ? 'self-end' : 'self-start'}`}>
              <div
                className={`px-3 py-2 rounded-lg text-sm ${
                  mine ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-800'
                }`}
              >
                {m.content}
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {mine ? 'Tú' : m.sender.name} · {new Date(m.createdAt).toLocaleTimeString()}
              </p>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="flex gap-2 mt-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Escribe un mensaje..."
          className="flex-1 border border-slate-300 rounded-md px-3 py-2 text-sm"
        />
        <button className="bg-brand-600 hover:bg-brand-700 text-white px-4 rounded-md text-sm font-medium">
          Enviar
        </button>
      </form>
    </div>
  );
}
