import React, { useState, useEffect } from 'react';
import {
  Droplet,
  PhoneCall,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  PlusCircle,
  Building2,
  Calendar,
  Layers,
  Siren,
  Check,
  HeartHandshake,
  ShieldAlert,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { BLOOD_GROUPS, formatBloodGroup } from '../utils/formatters';

export default function BloodBankPortal() {
  const [summary, setSummary] = useState([]);
  const [compatibilityMap, setCompatibilityMap] = useState({});
  const [emergencies, setEmergencies] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [lastBookingCode, setLastBookingCode] = useState('');
  const [showEmergencyForm, setShowEmergencyForm] = useState(false);
  const [activePledgeId, setActivePledgeId] = useState(null);

  const [pledgeForm, setPledgeForm] = useState({
    donorName: '',
    donorPhone: '',
    bloodGroup: 'O_POS',
    notes: '',
  });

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
      setSummary(sumRes.data.summary || []);
      setCompatibilityMap(sumRes.data.compatibilityMap || {});
      setEmergencies(emgRes.data || []);
    } catch (err) {
      console.error('Failed to load blood bank data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const notify = (msg, code = '') => {
    setStatusMsg(msg);
    setLastBookingCode(code);
    setTimeout(() => {
      setStatusMsg('');
      setLastBookingCode('');
    }, 6000);
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axiosClient.post('/bookings', booking);
      notify('Blood booking submitted! Save your tracking code:', res.data.bookingCode);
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
      notify('Urgent donor request published to live board!');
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

  const handlePledgeSubmit = async (e, emergencyId) => {
    e.preventDefault();
    try {
      await axiosClient.post(`/emergencies/${emergencyId}/respond`, pledgeForm);
      notify('Thank you! Your donor pledge has been recorded.');
      setActivePledgeId(null);
      setPledgeForm({ donorName: '', donorPhone: '', bloodGroup: 'O_POS', notes: '' });
      fetchData();
    } catch (err) {
      notify(err.response?.data?.error || 'Failed to record donor pledge');
    }
  };

  const handleCloseEmergency = async (id) => {
    try {
      await axiosClient.patch(`/emergencies/${id}/close`);
      notify('Emergency request marked as fulfilled.');
      fetchData();
    } catch (err) {
      notify('Failed to update emergency status');
    }
  };

  const groupTotals = BLOOD_GROUPS.map((bg) => {
    const matching = summary.filter((s) => s.bloodGroup === bg);
    const totalUnits = matching.reduce((acc, item) => acc + (item._sum?.units || 0), 0);
    const areas = matching.map((m) => `${m.storageArea} (${m._sum?.units})`);
    return { bloodGroup: bg, totalUnits, areas };
  });

  const visibleGroups = selectedGroup
    ? groupTotals.filter((item) => item.bloodGroup === selectedGroup)
    : groupTotals;

  const totalUnitsInBank = groupTotals.reduce((acc, g) => acc + g.totalUnits, 0);
  const availableTypesCount = groupTotals.filter((g) => g.totalUnits > 0).length;
  const compatibleTypes = selectedGroup ? compatibilityMap[selectedGroup] || [] : [];

  return (
    <div className="space-y-5">
      {statusMsg && (
        <div className="bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 px-4 py-3 rounded-xl flex flex-wrap items-center justify-between gap-2 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
          {lastBookingCode && (
            <span className="font-mono text-xs bg-black/40 px-2.5 py-1 rounded border border-emerald-500/30">
              {lastBookingCode}
            </span>
          )}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#11151f] border border-gray-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-400">Total Units Available</p>
            <p className="text-2xl font-bold text-white mt-0.5">{totalUnitsInBank}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400">
            <Droplet className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[#11151f] border border-gray-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-400">Blood Groups In Stock</p>
            <p className="text-2xl font-bold text-white mt-0.5">{availableTypesCount} / 8</p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[#11151f] border border-gray-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-400">Active Emergency Alerts</p>
            <p className="text-2xl font-bold text-white mt-0.5">{emergencies.length}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
            <Siren className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter & Emergency Trigger */}
      <div className="bg-[#11151f] border border-gray-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setSelectedGroup('')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              selectedGroup === ''
                ? 'bg-red-600 text-white'
                : 'bg-[#0b0f17] text-gray-400 hover:text-white border border-gray-800'
            }`}
          >
            All Groups
          </button>
          {BLOOD_GROUPS.map((bg) => (
            <button
              key={bg}
              onClick={() => setSelectedGroup(selectedGroup === bg ? '' : bg)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                selectedGroup === bg
                  ? 'bg-red-600 text-white'
                  : 'bg-[#0b0f17] text-gray-300 hover:border-gray-600 border border-gray-800'
              }`}
            >
              {formatBloodGroup(bg)}
            </button>
          ))}
        </div>

        <button
          onClick={() => setShowEmergencyForm(!showEmergencyForm)}
          className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          Post Urgent Requirement
        </button>
      </div>

      {/* Compatibility Banner when a blood group is filtered */}
      {selectedGroup && compatibleTypes.length > 0 && (
        <div className="bg-red-500/10 border border-red-500/25 rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-2 text-xs text-gray-200">
          <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
          <span>
            Compatible donor groups for <strong className="text-red-400">{formatBloodGroup(selectedGroup)}</strong>:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {compatibleTypes.map((c) => (
              <span key={c} className="bg-[#0b0f17] border border-gray-700 px-2 py-0.5 rounded font-semibold text-white">
                {formatBloodGroup(c)}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Emergency Form */}
      {showEmergencyForm && (
        <form
          onSubmit={handleEmergencySubmit}
          className="bg-[#11151f] border border-red-500/40 rounded-xl p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-red-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Broadcast Emergency Blood Requirement
            </h2>
            <button
              type="button"
              onClick={() => setShowEmergencyForm(false)}
              className="text-xs text-gray-400 hover:text-white"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              placeholder="Patient Name"
              required
              value={emergencyForm.patientName}
              onChange={(e) => setEmergencyForm({ ...emergencyForm, patientName: e.target.value })}
              className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="tel"
              placeholder="Contact Phone"
              required
              value={emergencyForm.contactPhone}
              onChange={(e) => setEmergencyForm({ ...emergencyForm, contactPhone: e.target.value })}
              className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={emergencyForm.bloodGroup}
                onChange={(e) => setEmergencyForm({ ...emergencyForm, bloodGroup: e.target.value })}
                className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2 text-sm"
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
                className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <input
              type="text"
              placeholder="Hospital / Location"
              required
              value={emergencyForm.location}
              onChange={(e) => setEmergencyForm({ ...emergencyForm, location: e.target.value })}
              className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2 text-sm"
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

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* Stock Cards */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Central Depository Availability
              </h2>
              <span className="text-[11px] text-gray-500">Click a card to select blood group</span>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="h-28 bg-[#11151f] border border-gray-800 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {visibleGroups.map((item) => {
                  const inStock = item.totalUnits > 0;
                  const isSelected = booking.bloodGroup === item.bloodGroup;
                  return (
                    <button
                      type="button"
                      key={item.bloodGroup}
                      onClick={() => setBooking({ ...booking, bloodGroup: item.bloodGroup })}
                      className={`text-left bg-[#11151f] border rounded-xl p-3.5 transition cursor-pointer ${
                        isSelected
                          ? 'border-red-500 ring-1 ring-red-500/40'
                          : inStock
                          ? 'border-gray-800 hover:border-gray-700'
                          : 'border-gray-800/50 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-2xl font-extrabold text-red-400">
                          {formatBloodGroup(item.bloodGroup)}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            inStock
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-gray-800 text-gray-400'
                          }`}
                        >
                          {inStock ? 'In Stock' : 'Empty'}
                        </span>
                      </div>

                      <p className="text-xl font-bold text-white mt-2.5">
                        {item.totalUnits}{' '}
                        <span className="text-xs font-normal text-gray-400">Units</span>
                      </p>

                      <p className="text-[11px] text-gray-400 mt-1 truncate" title={item.areas.join(', ')}>
                        {item.areas.length > 0 ? item.areas.join(' • ') : 'No active bags'}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Emergency Board */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2.5">
              Urgent Donor Requirements ({emergencies.length})
            </h2>
            {emergencies.length === 0 ? (
              <div className="bg-[#11151f] border border-gray-800 rounded-xl p-6 text-center text-sm text-gray-400">
                No active emergency blood requirements right now.
              </div>
            ) : (
              <div className="space-y-3">
                {emergencies.map((emg) => {
                  const pledgeCount = emg.responses?.length || 0;
                  const isPledging = activePledgeId === emg.id;

                  return (
                    <div
                      key={emg.id}
                      className="bg-[#11151f] border border-gray-800 border-l-4 border-l-red-500 rounded-xl p-4 space-y-3"
                    >
                      <div className="flex flex-wrap justify-between items-center gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="bg-red-500/20 text-red-400 text-xs font-bold px-2.5 py-0.5 rounded-md">
                              {formatBloodGroup(emg.bloodGroup)} • {emg.unitsNeeded} Unit(s)
                            </span>
                            <span className="bg-amber-500/15 text-amber-400 text-[10px] font-semibold px-2 py-0.5 rounded-md">
                              {emg.urgency}
                            </span>
                            <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-semibold px-2 py-0.5 rounded-md">
                              {pledgeCount} Donor Pledge(s)
                            </span>
                          </div>
                          <h3 className="font-semibold text-sm text-white">{emg.patientName}</h3>
                          <p className="text-xs text-gray-400 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-gray-500" />
                            {emg.location}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setActivePledgeId(isPledging ? null : emg.id);
                              setPledgeForm({ ...pledgeForm, bloodGroup: emg.bloodGroup });
                            }}
                            className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 border border-gray-700 text-gray-200 text-xs font-medium px-3 py-2 rounded-xl transition cursor-pointer"
                          >
                            <HeartHandshake className="w-3.5 h-3.5 text-red-400" />
                            I Can Donate
                          </button>
                          <a
                            href={`tel:${emg.contactPhone}`}
                            className="flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition"
                          >
                            <PhoneCall className="w-3.5 h-3.5" />
                            {emg.contactPhone}
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCloseEmergency(emg.id)}
                            className="flex items-center gap-1 bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/30 text-emerald-400 text-xs font-medium px-3 py-2 rounded-xl transition cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Fulfilled
                          </button>
                        </div>
                      </div>

                      {isPledging && (
                        <form
                          onSubmit={(e) => handlePledgeSubmit(e, emg.id)}
                          className="bg-[#0b0f17] border border-gray-800 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-4 gap-2.5"
                        >
                          <input
                            type="text"
                            placeholder="Your Name"
                            required
                            value={pledgeForm.donorName}
                            onChange={(e) => setPledgeForm({ ...pledgeForm, donorName: e.target.value })}
                            className="bg-[#11151f] border border-gray-700 rounded-lg px-3 py-1.5 text-xs"
                          />
                          <input
                            type="tel"
                            placeholder="Your Phone"
                            required
                            value={pledgeForm.donorPhone}
                            onChange={(e) => setPledgeForm({ ...pledgeForm, donorPhone: e.target.value })}
                            className="bg-[#11151f] border border-gray-700 rounded-lg px-3 py-1.5 text-xs"
                          />
                          <select
                            value={pledgeForm.bloodGroup}
                            onChange={(e) => setPledgeForm({ ...pledgeForm, bloodGroup: e.target.value })}
                            className="bg-[#11151f] border border-gray-700 rounded-lg px-3 py-1.5 text-xs"
                          >
                            {BLOOD_GROUPS.map((bg) => (
                              <option key={bg} value={bg}>{formatBloodGroup(bg)}</option>
                            ))}
                          </select>
                          <button
                            type="submit"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg px-3 py-1.5 cursor-pointer"
                          >
                            Confirm Pledge
                          </button>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Booking Form */}
        <div className="bg-[#11151f] border border-gray-800 rounded-xl p-5 h-fit">
          <div className="flex items-center gap-2 mb-1">
            <Droplet className="w-4 h-4 text-red-500" />
            <h2 className="text-base font-bold text-white">Book Blood Units</h2>
          </div>
          <p className="text-xs text-gray-400 mb-4">
            Reserve available units from the central depository.
          </p>

          <form onSubmit={handleBookingSubmit} className="space-y-3">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Patient Name</label>
              <input
                type="text"
                placeholder="Full name"
                required
                value={booking.patientName}
                onChange={(e) => setBooking({ ...booking, patientName: e.target.value })}
                className="w-full bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">Contact Number</label>
              <input
                type="tel"
                placeholder="Phone number"
                required
                value={booking.patientPhone}
                onChange={(e) => setBooking({ ...booking, patientPhone: e.target.value })}
                className="w-full bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">Hospital Name</label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Hospital / Clinic"
                  required
                  value={booking.hospitalName}
                  onChange={(e) => setBooking({ ...booking, hospitalName: e.target.value })}
                  className="w-full bg-[#0b0f17] border border-gray-700 rounded-xl pl-9 pr-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Blood Group</label>
                <select
                  value={booking.bloodGroup}
                  onChange={(e) => setBooking({ ...booking, bloodGroup: e.target.value })}
                  className="w-full bg-[#0b0f17] border border-gray-700 rounded-xl px-3 py-2 text-sm"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>{formatBloodGroup(bg)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Units</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  required
                  value={booking.unitsRequired}
                  onChange={(e) => setBooking({ ...booking, unitsRequired: e.target.value })}
                  className="w-full bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2 text-sm"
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
                  className="w-full bg-[#0b0f17] border border-gray-700 rounded-xl pl-9 pr-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 rounded-xl transition cursor-pointer mt-1"
            >
              Submit Booking
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
