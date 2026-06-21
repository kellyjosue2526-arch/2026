import React from 'react';
import { Routes, Route } from 'react-router-dom';

import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import LostNew from './pages/LostNew';
import FoundNew from './pages/FoundNew';
import MapPage from './pages/MapPage';
import ItemDetail from './pages/ItemDetail';
import Matches from './pages/Matches';
import Chat from './pages/Chat';
import DeliveryShowQR from './pages/DeliveryShowQR';
import DeliveryScan from './pages/DeliveryScan';
import AccountSettings from './pages/AccountSettings';

export default function App() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="pb-16">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/items/:id" element={<ItemDetail />} />

          <Route
            path="/lost/new"
            element={
              <ProtectedRoute>
                <LostNew />
              </ProtectedRoute>
            }
          />
          <Route
            path="/found/new"
            element={
              <ProtectedRoute>
                <FoundNew />
              </ProtectedRoute>
            }
          />
          <Route
            path="/matches"
            element={
              <ProtectedRoute>
                <Matches />
              </ProtectedRoute>
            }
          />
          <Route
            path="/account"
            element={
              <ProtectedRoute>
                <AccountSettings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/chat/:chatId"
            element={
              <ProtectedRoute>
                <Chat />
              </ProtectedRoute>
            }
          />
          <Route
            path="/deliveries/:id/show-qr"
            element={
              <ProtectedRoute>
                <DeliveryShowQR />
              </ProtectedRoute>
            }
          />
          <Route
            path="/deliveries/:id/scan"
            element={
              <ProtectedRoute>
                <DeliveryScan />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<p className="text-center mt-12">Página no encontrada.</p>} />
        </Routes>
      </main>
    </div>
  );
}
