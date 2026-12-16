import React from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import BloodBankPortal from './components/BloodBankPortal';
import InventoryPage from './pages/InventoryPage';

export default function App() {
  return (
    <BrowserRouter>
      <nav className="bg-[#11151f] border-b border-gray-800 px-6 py-3 flex items-center justify-between text-gray-200">
        <span className="font-bold text-red-500">BloodBank OS</span>
        <div className="flex gap-4 text-sm">
          <Link to="/" className="hover:text-red-400">Public Portal</Link>
          <Link to="/inventory" className="hover:text-red-400">Central Depository</Link>
        </div>
      </nav>
      <Routes>
        <Route path="/" element={<BloodBankPortal />} />
        <Route path="/inventory" element={<InventoryPage />} />
      </Routes>
    </BrowserRouter>
  );
}
