import { useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import {
  Droplet,
  LayoutDashboard,
  Database,
  Users,
  UserRound,
  LogIn,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import './App.css';
import { useAuth } from './context/AuthContext';
import BloodBankPortal from './components/BloodBankPortal';
import InventoryPage from './pages/InventoryPage';
import DonorsPage from './pages/DonorsPage';
import LoginAndTrackPage from './pages/LoginAndTrackPage';
import DonorPortalPage from './pages/DonorPortalPage';

function StaffRoute({ children }) {
  const { user } = useAuth();
  if (!user || (user.role !== 'ADMIN' && user.role !== 'STAFF')) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function AdminRoute({ children }) {
  const { user } = useAuth();
  if (!user || user.role !== 'ADMIN') {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function DonorRoute({ children }) {
  const { user } = useAuth();
  if (!user || user.role !== 'DONOR') {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isOperator = user?.role === 'ADMIN' || user?.role === 'STAFF';

  const navItems = [
    { to: '/', label: 'Community dashboard', icon: LayoutDashboard, end: true },
    ...(isOperator || !user ? [{ to: '/donors', label: isOperator ? 'Donor records' : 'Donor directory', icon: Users, end: false }] : []),
    ...(user?.role === 'DONOR' ? [
      { to: '/donor', label: 'My donor account', icon: UserRound, end: false },
      { to: '/donors', label: 'Donor directory', icon: Users, end: false },
    ] : []),
    ...(user?.role === 'STAFF' ? [{ to: '/inventory', label: 'Staff workspace', icon: Database, end: false }] : []),
    ...(user?.role === 'ADMIN' ? [{ to: '/admin', label: 'Administrator workspace', icon: SlidersHorizontal, end: false }] : []),
    { to: '/login', label: user ? 'Booking tracker' : 'Sign in', icon: LogIn, end: false },
  ];

  const linkClass = ({ isActive }) =>
    `nav-item ${isActive ? 'nav-item-active' : ''}`;

  return (
    <BrowserRouter>
      <div className="app-shell">
        {/* Desktop Sidebar */}
        <aside className="desktop-sidebar">
          <div className="brand">
            <div className="brand-mark">
              <Droplet className="w-5 h-5" />
            </div>
            <div>
              <h1>JeevanSetu</h1>
              <p>रक्तदान · जीवनदान</p>
            </div>
          </div>

          <nav className="sidebar-nav">
            <p className="nav-label">Workspace</p>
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

          <div className="sidebar-footer">
            {user ? (
              <div className="staff-card">
                <div className="staff-details">
                  <div className="staff-avatar">{user.name?.charAt(0) || 'U'}</div>
                  <div>
                    <p>{user.name}</p>
                    <span>{user.role}</span>
                  </div>
                </div>
                <button onClick={logout} className="sign-out">
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="system-status">
                <ShieldCheck className="w-4 h-4" />
                <div>
                  <p>Public access</p>
                  <span>Bookings & donor directory</span>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex">
            <div
              className="fixed inset-0 bg-black/60"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="mobile-sidebar">
              <div className="mobile-brand">
                <span>
                  <Droplet className="w-4 h-4" /> JeevanSetu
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
        <div className="main-column">
          <header className="topbar">
            <div className="topbar-title">
              <button
                onClick={() => setMobileOpen(true)}
                className="mobile-menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span>{user?.role === 'ADMIN' ? 'Administrator workspace' : user?.role === 'STAFF' ? 'Blood-bank operations' : user?.role === 'DONOR' ? 'Donor services' : 'Community blood services'}</span>
            </div>

            <span className="live-status">
              <span />
              {user?.role || 'Community'}
            </span>
          </header>

          <main className="main-content">
            <Routes>
              <Route path="/" element={<BloodBankPortal />} />
              <Route path="/donors" element={<DonorsPage />} />
              <Route
                path="/donor"
                element={
                  <DonorRoute>
                    <DonorPortalPage />
                  </DonorRoute>
                }
              />
              <Route
                path="/inventory"
                element={
                  <StaffRoute>
                    <InventoryPage />
                  </StaffRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <InventoryPage />
                  </AdminRoute>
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
