import React, { useState, useEffect } from 'react';
import {
  Droplet,
  PhoneCall,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  PlusCircle,
  Search,
  Building2,
  Calendar,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { BLOOD_GROUPS, formatBloodGroup } from '../utils/formatters';

export default function BloodBankPortal() {
  const [summary, setSummary] = useState([]);
  const [emergencies, setEmergencies] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [showEmergencyForm, setShowEmergencyForm] = useState(false);

  const [booking, setBooking] = useState({
    patientName: '',
    patientPhone: '',
    hospitalName: '',
    bloodGroup: 'O_POS',
    unitsRequired: 1,
    requiredDate: '',
  });

  const [emergencyForm, setEmergencyForm] = useState({
    patientName: '',
    contactPhone: '',
    bloodGroup: 'O_NEG',
    unitsNeeded: 1,
    location: '',
    urgency: 'CRITICAL',
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [sumRes, emgRes] = await Promise.all([
        axiosClient.get('/deposits/summary'),
        axiosClient.get('/emergencies'),
      ]);
      setSummary(sumRes.data);
      setEmergencies(emgRes.data);
    } catch (err) {
      console.error('Failed to load blood bank data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const notify = (msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 4000);
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post('/bookings', booking);
      notify('Blood booking request submitted successfully!');
      setBooking({
        patientName: '',
        patientPhone: '',
        hospitalName: '',
        bloodGroup: 'O_POS',
        unitsRequired: 1,
        requiredDate: '',
      });
    } catch (err) {
      notify(err.response?.data?.error || 'Failed to submit booking');
    }
  };

  const handleEmergencySubmit = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post('/emergencies', emergencyForm);
      notify('Urgent donor request posted to live board!');
      setEmergencyForm({
        patientName: '',
        contactPhone: '',
        bloodGroup: 'O_NEG',
        unitsNeeded: 1,
        location: '',
        urgency: 'CRITICAL',
      });
      setShowEmergencyForm(false);
      fetchData();
    } catch (err) {
      notify(err.response?.data?.error || 'Failed to post emergency');
    }
  };

  // Aggregate total units per blood group across storage areas
  const groupTotals = BLOOD_GROUPS.map((bg) => {
    const matching = summary.filter((s) => s.bloodGroup === bg);
    const totalUnits = matching.reduce((acc, item) => acc + (item._sum?.units || 0), 0);
    const areas = matching.map((m) => `${m.storageArea} (${m._sum?.units})`);
    return { bloodGroup: bg, totalUnits, areas };
  }).filter((item) => !selectedGroup || item.bloodGroup === selectedGroup);

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {statusMsg && (
        <div className="bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 px-4 py-3 rounded-xl flex items-center gap-2 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Top Filter Bar */}
      <div className="bg-[#11151f] border border-gray-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Live Blood Availability & Emergency Board</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            Real-time central depository stock and urgent donor requirements
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              className="bg-[#0b0f17] border border-gray-700 hover:border-gray-600 rounded-xl pl-9 pr-4 py-2 text-sm text-gray-200 focus:outline-none focus:border-red-500"
            >
              <option value="">All Blood Groups</option>
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  Group {formatBloodGroup(bg)}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setShowEmergencyForm(!showEmergencyForm)}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-4 py-2 rounded-xl transition cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Post Urgent Need
          </button>
        </div>
      </div>

      {/* Collapsible Emergency Request Form */}
      {showEmergencyForm && (
        <form
          onSubmit={handleEmergencySubmit}
          className="bg-[#11151f] border border-red-500/40 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-red-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Broadcast Emergency Blood Requirement
            </h2>
            <button
              type="button"
              onClick={() => setShowEmergencyForm(false)}
              className="text-xs text-gray-400 hover:text-white"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              placeholder="Patient Name"
              required
              value={emergencyForm.patientName}
              onChange={(e) => setEmergencyForm({ ...emergencyForm, patientName: e.target.value })}
              className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-red-500"
            />
            <input
              type="tel"
              placeholder="Contact Phone"
              required
              value={emergencyForm.contactPhone}
              onChange={(e) => setEmergencyForm({ ...emergencyForm, contactPhone: e.target.value })}
              className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-red-500"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={emergencyForm.bloodGroup}
                onChange={(e) => setEmergencyForm({ ...emergencyForm, bloodGroup: e.target.value })}
                className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-red-500"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>{formatBloodGroup(bg)}</option>
                ))}
              </select>
              <input
                type="number"
                min="1"
                placeholder="Units"
                required
                value={emergencyForm.unitsNeeded}
                onChange={(e) => setEmergencyForm({ ...emergencyForm, unitsNeeded: e.target.value })}
                className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-red-500"
              />
            </div>
            <input
              type="text"
              placeholder="Hospital / Location"
              required
              value={emergencyForm.location}
              onChange={(e) => setEmergencyForm({ ...emergencyForm, location: e.target.value })}
              className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-red-500"
            />
            <button
              type="submit"
              className="bg-red-600 hover:bg-red-700 text-white font-medium rounded-xl px-4 py-2 text-sm transition cursor-pointer"
            >
              Publish Alert
            </button>
          </div>
        </form>
      )}

      {/* Main 3-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Stock Cards & Emergency Board */}
        <div className="lg:col-span-2 space-y-6">
          {/* Blood Group Stock Cards */}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400 mb-3">
              Central Depository Stock
            </h2>
            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="h-28 bg-[#11151f] border border-gray-800 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {groupTotals.map((item) => {
                  const inStock = item.totalUnits > 0;
                  return (
                    <div
                      key={item.bloodGroup}
                      className={`bg-[#11151f] border rounded-xl p-4 transition ${
                        inStock ? 'border-gray-800 hover:border-red-500/40' : 'border-gray-800/50 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-2xl font-extrabold text-red-400">
                          {formatBloodGroup(item.bloodGroup)}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            inStock
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-gray-800 text-gray-400'
                          }`}
                        >
                          {inStock ? 'Available' : 'Empty'}
                        </span>
                      </div>

                      <p className="text-xl font-bold text-white mt-3">
                        {item.totalUnits} <span className="text-xs font-normal text-gray-400">Units</span>
                      </p>

                      <p className="text-xs text-gray-400 mt-1 truncate" title={item.areas.join(', ')}>
                        {item.areas.length > 0 ? item.areas.join(' • ') : 'No active bags'}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Emergency Donor Requirements */}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400 mb-3">
              Urgent Donor Requirements ({emergencies.length})
            </h2>
            {emergencies.length === 0 ? (
              <div className="bg-[#11151f] border border-gray-800 rounded-xl p-6 text-center text-sm text-gray-400">
                No active emergency blood requests right now.
              </div>
            ) : (
              <div className="space-y-3">
                {emergencies.map((emg) => (
                  <div
                    key={emg.id}
                    className="bg-[#11151f] border border-gray-800 border-l-4 border-l-red-500 rounded-xl p-4 flex flex-wrap justify-between items-center gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="bg-red-500/20 text-red-400 text-xs font-bold px-2.5 py-0.5 rounded-md">
                          {formatBloodGroup(emg.bloodGroup)} • {emg.unitsNeeded} Unit(s)
                        </span>
                        <span className="bg-amber-500/15 text-amber-400 text-[11px] font-semibold px-2 py-0.5 rounded-md">
                          {emg.urgency}
                        </span>
                      </div>
                      <h3 className="font-semibold text-white">{emg.patientName}</h3>
                      <p className="text-xs text-gray-400 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-gray-500" />
                        {emg.location}
                      </p>
                    </div>

                    <a
                      href={`tel:${emg.contactPhone}`}
                      className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-4 py-2 rounded-xl transition"
                    >
                      <PhoneCall className="w-4 h-4" />
                      {emg.contactPhone}
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Patient Blood Booking Form */}
        <div className="bg-[#11151f] border border-gray-800 rounded-2xl p-5 h-fit">
          <div className="flex items-center gap-2 mb-1">
            <Droplet className="w-5 h-5 text-red-500" />
            <h2 className="text-lg font-bold text-white">Book Blood Units</h2>
          </div>
          <p className="text-xs text-gray-400 mb-4">
            Reserve available units from the central depository for a patient.
          </p>

          <form onSubmit={handleBookingSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Patient Full Name</label>
              <input
                type="text"
                placeholder="e.g., Arjun Sen"
                required
                value={booking.patientName}
                onChange={(e) => setBooking({ ...booking, patientName: e.target.value })}
                className="w-full bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-red-500"
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">Contact Number</label>
              <input
                type="tel"
                placeholder="e.g., 9830012345"
                required
                value={booking.patientPhone}
                onChange={(e) => setBooking({ ...booking, patientPhone: e.target.value })}
                className="w-full bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-red-500"
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">Hospital / Clinic Name</label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Hospital name"
                  required
                  value={booking.hospitalName}
                  onChange={(e) => setBooking({ ...booking, hospitalName: e.target.value })}
                  className="w-full bg-[#0b0f17] border border-gray-700 rounded-xl pl-9 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Blood Group</label>
                <select
                  value={booking.bloodGroup}
                  onChange={(e) => setBooking({ ...booking, bloodGroup: e.target.value })}
                  className="w-full bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-red-500"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>{formatBloodGroup(bg)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Units Required</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  required
                  value={booking.unitsRequired}
                  onChange={(e) => setBooking({ ...booking, unitsRequired: e.target.value })}
                  className="w-full bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">Required Date</label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="date"
                  required
                  value={booking.requiredDate}
                  onChange={(e) => setBooking({ ...booking, requiredDate: e.target.value })}
                  className="w-full bg-[#0b0f17] border border-gray-700 rounded-xl pl-9 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 rounded-xl transition cursor-pointer mt-2"
            >
              Submit Blood Booking
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
