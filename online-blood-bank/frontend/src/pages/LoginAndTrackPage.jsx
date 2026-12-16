import React, { useState } from 'react';
import { Lock, Search, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axiosClient from '../api/axiosClient';
import { formatBloodGroup, formatDate } from '../utils/formatters';

export default function LoginAndTrackPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'STAFF',
  });
  const [authError, setAuthError] = useState('');

  const [lookupQuery, setLookupQuery] = useState('');
  const [bookings, setBookings] = useState([]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      if (isRegister) {
        await register(authForm);
      } else {
        await login(authForm.email, authForm.password);
      }
      navigate('/inventory');
    } catch (err) {
      setAuthError(err.response?.data?.error || 'Authentication failed');
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    const res = await axiosClient.get('/bookings/lookup', { params: { query: lookupQuery } });
    setBookings(res.data);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Left: Staff / Admin Login */}
      <div className="bg-[#11151f] border border-gray-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Lock className="w-5 h-5 text-red-500" />
          <h2 className="text-lg font-bold text-white">
            {isRegister ? 'Create Staff / Admin Account' : 'Staff & Admin Login'}
          </h2>
        </div>

        {authError && (
          <div className="bg-red-500/15 border border-red-500/40 text-red-300 px-3 py-2 rounded-xl text-xs">
            {authError}
          </div>
        )}

        <form onSubmit={handleAuthSubmit} className="space-y-3">
          {isRegister && (
            <>
              <input
                type="text"
                placeholder="Full Name"
                required
                value={authForm.name}
                onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                className="w-full bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <input
                type="tel"
                placeholder="Phone Number"
                required
                value={authForm.phone}
                onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                className="w-full bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <select
                value={authForm.role}
                onChange={(e) => setAuthForm({ ...authForm, role: e.target.value })}
                className="w-full bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm"
              >
                <option value="STAFF">Blood Bank Staff</option>
                <option value="ADMIN">Administrator</option>
              </select>
            </>
          )}

          <input
            type="email"
            placeholder="Email Address"
            required
            value={authForm.email}
            onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
            className="w-full bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            placeholder="Password"
            required
            value={authForm.password}
            onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
            className="w-full bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm"
          />

          <button
            type="submit"
            className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer"
          >
            {isRegister ? 'Register & Sign In' : 'Sign In'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setIsRegister(!isRegister)}
          className="text-xs text-gray-400 hover:text-red-400 transition cursor-pointer"
        >
          {isRegister ? 'Already have a staff account? Sign in' : 'Need a staff/admin account? Register here'}
        </button>
      </div>

      {/* Right: Patient Booking Status Lookup */}
      <div className="bg-[#11151f] border border-gray-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <h2 className="text-lg font-bold text-white">Track Blood Booking Status</h2>
        </div>
        <p className="text-xs text-gray-400">
          Enter the patient contact phone number or booking reference code to check real-time approval status.
        </p>

        <form onSubmit={handleLookup} className="flex gap-2">
          <input
            type="text"
            placeholder="Phone number or Booking ID..."
            required
            value={lookupQuery}
            onChange={(e) => setLookupQuery(e.target.value)}
            className="flex-1 bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
          >
            <Search className="w-4 h-4" />
            Track
          </button>
        </form>

        <div className="space-y-2.5 pt-2">
          {bookings.map((b) => (
            <div key={b.id} className="bg-[#0b0f17] border border-gray-800 rounded-xl p-3.5 flex justify-between items-center">
              <div>
                <p className="text-sm font-semibold text-white">
                  {b.patientName} • <span className="text-red-400">{formatBloodGroup(b.bloodGroup)} ({b.unitsRequired}u)</span>
                </p>
                <p className="text-xs text-gray-400">{b.hospitalName} • Needed {formatDate(b.requiredDate)}</p>
                <p className="text-[10px] font-mono text-gray-500 mt-1">Ref: {b.bookingCode}</p>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-red-500/15 text-red-400 border border-red-500/30">
                {b.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
