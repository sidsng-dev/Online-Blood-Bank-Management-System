import React, { useEffect, useState } from 'react';
import { Users, MapPin, Phone, CheckCircle, Clock, UserPlus } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { BLOOD_GROUPS, formatBloodGroup, formatDate } from '../utils/formatters';

export default function DonorsPage() {
  const [donors, setDonors] = useState([]);
  const [filterGroup, setFilterGroup] = useState('');
  const [filterCity, setFilterCity] = useState('');
  const [showRegister, setShowRegister] = useState(false);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    bloodGroup: 'O_POS',
    city: '',
    lastDonationDate: '',
  });

  const loadDonors = async () => {
    const params = {};
    if (filterGroup) params.bloodGroup = filterGroup;
    if (filterCity) params.city = filterCity;
    const res = await axiosClient.get('/donors', { params });
    setDonors(res.data);
  };

  useEffect(() => {
    loadDonors();
  }, [filterGroup, filterCity]);

  const handleRegisterDonor = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post('/auth/register', { ...form, role: 'DONOR' });
      setMsg('Donor registered and added to the live directory!');
      setShowRegister(false);
      setForm({ name: '', email: '', phone: '', password: '', bloodGroup: 'O_POS', city: '', lastDonationDate: '' });
      loadDonors();
    } catch (err) {
      setMsg(err.response?.data?.error || 'Registration failed');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Verified Donor Directory</h1>
          <p className="text-xs text-gray-400">
            Search active donors by blood group & city with 90-day donation eligibility tracking.
          </p>
        </div>

        <button
          onClick={() => setShowRegister(!showRegister)}
          className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Register as Donor
        </button>
      </div>

      {msg && (
        <div className="bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 px-4 py-3 rounded-xl text-sm">
          {msg}
        </div>
      )}

      {showRegister && (
        <form onSubmit={handleRegisterDonor} className="bg-[#11151f] border border-gray-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="Full Name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2 text-sm"
          />
          <input
            type="email"
            placeholder="Email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2 text-sm"
          />
          <input
            type="tel"
            placeholder="Phone Number"
            required
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2 text-sm"
          />
          <input
            type="password"
            placeholder="Create Password"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2 text-sm"
          />
          <select
            value={form.bloodGroup}
            onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
            className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2 text-sm"
          >
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg} value={bg}>{formatBloodGroup(bg)}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="City (e.g., Kolkata)"
            required
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2 text-sm"
          />
          <input
            type="date"
            title="Last Donation Date (leave blank if first time)"
            value={form.lastDonationDate}
            onChange={(e) => setForm({ ...form, lastDonationDate: e.target.value })}
            className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2 text-sm"
          />
          <button type="submit" className="bg-red-600 hover:bg-red-700 text-white rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer">
            Save Donor Profile
          </button>
        </form>
      )}

      {/* Search Filters */}
      <div className="bg-[#11151f] border border-gray-800 rounded-xl p-4 flex flex-wrap gap-3">
        <select
          value={filterGroup}
          onChange={(e) => setFilterGroup(e.target.value)}
          className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2 text-sm"
        >
          <option value="">All Blood Groups</option>
          {BLOOD_GROUPS.map((bg) => (
            <option key={bg} value={bg}>{formatBloodGroup(bg)}</option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Filter by city..."
          value={filterCity}
          onChange={(e) => setFilterCity(e.target.value)}
          className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2 text-sm"
        />
      </div>

      {/* Donor Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {donors.map((donor) => (
          <div key={donor.id} className="bg-[#11151f] border border-gray-800 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xl font-extrabold text-red-400">
                {formatBloodGroup(donor.bloodGroup)}
              </span>
              {donor.isEligible ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 px-2.5 py-0.5 rounded-full">
                  <CheckCircle className="w-3 h-3" /> Eligible Now
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-amber-500/15 text-amber-400 px-2.5 py-0.5 rounded-full">
                  <Clock className="w-3 h-3" /> Cooldown Period
                </span>
              )}
            </div>

            <div>
              <h3 className="font-semibold text-white text-sm">{donor.name}</h3>
              <p className="text-xs text-gray-400 flex items-center gap-1.5 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-gray-500" />
                {donor.city || 'Location not specified'}
              </p>
              <p className="text-[11px] text-gray-500 mt-1">
                Last donated: {donor.lastDonationDate ? formatDate(donor.lastDonationDate) : 'First-time donor'}
              </p>
            </div>

            <a
              href={`tel:${donor.phone}`}
              className="w-full flex items-center justify-center gap-2 bg-[#0b0f17] hover:bg-red-600/20 border border-gray-700 hover:border-red-500/40 text-gray-200 text-xs font-medium py-2 rounded-xl transition"
            >
              <Phone className="w-3.5 h-3.5 text-red-400" />
              {donor.phone}
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
