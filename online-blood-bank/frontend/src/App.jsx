import React from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { Droplet, LayoutDashboard, Database } from 'lucide-react';
import BloodBankPortal from './components/BloodBankPortal';
import InventoryPage from './pages/InventoryPage';

export default function App() {
  const linkClass = ({ isActive }) =>
    `flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition ${
      isActive
        ? 'bg-red-600/15 text-red-400 border border-red-500/30'
        : 'text-gray-400 hover:text-gray-100 hover:bg-white/5'
    }`;

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#0b0f17] text-gray-100 flex flex-col">
        <nav className="sticky top-0 z-50 bg-[#11151f]/90 backdrop-blur-md border-b border-gray-800/80 px-6 py-3.5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="bg-red-600/20 border border-red-500/30 p-2 rounded-lg">
                <Droplet className="w-5 h-5 text-red-500 fill-red-500/30" />
              </div>
              <div>
                <span className="font-bold text-lg tracking-tight text-white">HemoVault</span>
                <span className="hidden sm:inline-block ml-2 text-xs text-gray-400 border-l border-gray-700 pl-2">
                  Blood Bank & Emergency Network
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <NavLink to="/" end className={linkClass}>
                <LayoutDashboard className="w-4 h-4" />
                Public Portal
              </NavLink>
              <NavLink to="/inventory" className={linkClass}>
                <Database className="w-4 h-4" />
                Central Depository
              </NavLink>
            </div>
          </div>
        </nav>

        <main className="flex-1">
          <Routes>
            <Route path="/" element={<BloodBankPortal />} />
            <Route path="/inventory" element={<InventoryPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
