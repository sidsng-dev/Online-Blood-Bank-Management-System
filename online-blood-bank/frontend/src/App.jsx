import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import {
  Droplet,
  LayoutDashboard,
  Database,
  Users,
  LogIn,
  LogOut,
  Menu,
  X,
  Activity,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from './context/AuthContext';
import BloodBankPortal from './components/BloodBankPortal';
import InventoryPage from './pages/InventoryPage';
import DonorsPage from './pages/DonorsPage';
import LoginAndTrackPage from './pages/LoginAndTrackPage';

function StaffRoute({ children }) {
  const { user } = useAuth();
  if (!user || (user.role !== 'ADMIN' && user.role !== 'STAFF')) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/', label: 'Live Portal & Bookings', icon: LayoutDashboard, end: true },
    { to: '/donors', label: 'Donors & Eligibility', icon: Users, end: false },
    { to: '/inventory', label: 'Central Depository', icon: Database, end: false },
    { to: '/login', label: user ? 'Booking Tracker' : 'Staff Login & Track', icon: LogIn, end: false },
  ];

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
      isActive
        ? 'bg-red-600/15 text-red-400 border border-red-500/30 shadow-sm'
        : 'text-gray-400 hover:text-gray-100 hover:bg-white/[0.04]'
    }`;

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#0b0f17] text-gray-100 flex">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-[#11151f] border-r border-gray-800/80 z-40">
          <div className="p-5 border-b border-gray-800/80 flex items-center gap-3">
            <div className="bg-red-600/20 border border-red-500/30 p-2 rounded-xl">
              <Droplet className="w-5 h-5 text-red-500 fill-red-500/30" />
            </div>
            <div>
              <h1 className="font-bold text-base tracking-tight text-white">HemoVault</h1>
              <p className="text-[11px] text-gray-400">Blood Bank OS</p>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-1.5">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-gray-500 mb-2">
              Operations
            </p>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="p-4 border-t border-gray-800/80 space-y-2.5">
            {user ? (
              <div className="bg-[#0b0f17] border border-gray-800 rounded-xl p-3 space-y-2">
                <div className="text-xs">
                  <p className="font-semibold text-white truncate">{user.name}</p>
                  <p className="text-[11px] text-red-400">{user.role}</p>
                </div>
                <button
                  onClick={logout}
                  className="w-full flex items-center justify-center gap-1.5 text-xs bg-white/5 hover:bg-red-600/20 text-gray-300 hover:text-red-300 py-1.5 rounded-lg transition cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="bg-[#0b0f17] border border-gray-800 rounded-xl p-3 flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="text-xs">
                  <p className="font-medium text-gray-200">Depository Online</p>
                  <p className="text-[11px] text-gray-500">Auto-expiry monitor active</p>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <div
              className="fixed inset-0 bg-black/60"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative w-64 bg-[#11151f] border-r border-gray-800 p-4 flex flex-col z-10">
              <div className="flex items-center justify-between pb-4 border-b border-gray-800">
                <span className="font-bold text-white flex items-center gap-2">
                  <Droplet className="w-4 h-4 text-red-500" /> HemoVault
                </span>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileOpen(false)}
                      className={linkClass}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 md:pl-64 flex flex-col min-w-0">
          <header className="sticky top-0 z-30 bg-[#11151f]/85 backdrop-blur-md border-b border-gray-800/80 px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="md:hidden p-1.5 rounded-lg bg-white/5 text-gray-300"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <Activity className="w-3.5 h-3.5 text-red-400" />
                <span>Central Depository & Emergency Donor Network</span>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Sync
            </span>
          </header>

          <main className="flex-1 p-5 max-w-7xl w-full mx-auto">
            <Routes>
              <Route path="/" element={<BloodBankPortal />} />
              <Route path="/donors" element={<DonorsPage />} />
              <Route
                path="/inventory"
                element={
                  <StaffRoute>
                    <InventoryPage />
                  </StaffRoute>
                }
              />
              <Route path="/login" element={<LoginAndTrackPage />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}
