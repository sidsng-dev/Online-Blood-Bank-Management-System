import React, { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';
import { BLOOD_GROUPS, formatBloodGroup } from '../utils/formatters';

export default function BloodBankPortal() {
  const [summary, setSummary] = useState([]);
  const [emergencies, setEmergencies] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState('');
  const [booking, setBooking] = useState({
    patientName: '',
    patientPhone: '',
    hospitalName: '',
    bloodGroup: 'O_POS',
    unitsRequired: 1,
    requiredDate: '',
  });

  const fetchData = async () => {
    try {
      const [sumRes, emgRes] = await Promise.all([
        axiosClient.get('/deposits/summary'),
        axiosClient.get('/emergencies'),
      ]);
      setSummary(sumRes.data);
      setEmergencies(emgRes.data);
    } catch (err) {
      console.error('Failed to load blood bank data:', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    await axiosClient.post('/bookings', booking);
    setBooking({
      patientName: '',
      patientPhone: '',
      hospitalName: '',
      bloodGroup: 'O_POS',
      unitsRequired: 1,
      requiredDate: '',
    });
  };

  const filteredSummary = selectedGroup
    ? summary.filter((item) => item.bloodGroup === selectedGroup)
    : summary;

  return (
    <div className="min-h-screen bg-[#0b0f17] text-gray-100 p-6">
      <header className="max-w-6xl mx-auto mb-8 flex flex-wrap justify-between items-center border-b border-gray-800 pb-4">
        <h1 className="text-2xl font-bold text-red-500">Central Blood Bank Depository</h1>
        <select
          value={selectedGroup}
          onChange={(e) => setSelectedGroup(e.target.value)}
          className="bg-[#11151f] border border-gray-700 rounded-lg px-3 py-2 text-sm"
        >
          <option value="">All Blood Groups</option>
          {BLOOD_GROUPS.map((bg) => (
            <option key={bg} value={bg}>{formatBloodGroup(bg)}</option>
          ))}
        </select>
      </header>

      <main className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-semibold">Live Depository Stock</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {filteredSummary.map((item, idx) => (
              <div key={idx} className="bg-[#11151f] border border-gray-800 rounded-xl p-4">
                <span className="text-2xl font-bold text-red-400">{formatBloodGroup(item.bloodGroup)}</span>
                <p className="text-sm text-gray-400 mt-1">{item.storageArea}</p>
                <p className="text-lg font-semibold mt-2">{item._sum.units} Units</p>
              </div>
            ))}
          </div>

          <h2 className="text-lg font-semibold pt-4">Urgent Donor Requirements</h2>
          <div className="space-y-3">
            {emergencies.map((emg) => (
              <div key={emg.id} className="bg-[#11151f] border-l-4 border-red-600 rounded-lg p-4 flex justify-between items-center">
                <div>
                  <span className="bg-red-600/20 text-red-400 text-xs font-bold px-2 py-1 rounded">
                    {formatBloodGroup(emg.bloodGroup)} • {emg.unitsNeeded} Units
                  </span>
                  <h3 className="font-semibold mt-1">{emg.patientName} — {emg.location}</h3>
                  <p className="text-sm text-gray-400">Contact: {emg.contactPhone}</p>
                </div>
                <a
                  href={`tel:${emg.contactPhone}`}
                  className="bg-red-600 hover:bg-red-700 text-white text-sm px-4 py-2 rounded-lg"
                >
                  Call Now
                </a>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-[#11151f] border border-gray-800 rounded-xl p-5 h-fit">
          <h2 className="text-lg font-semibold mb-4">Book Blood Units</h2>
          <form onSubmit={handleBookingSubmit} className="space-y-3">
            <input
              type="text"
              placeholder="Patient Name"
              required
              value={booking.patientName}
              onChange={(e) => setBooking({ ...booking, patientName: e.target.value })}
              className="w-full bg-[#0b0f17] border border-gray-700 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="tel"
              placeholder="Contact Number"
              required
              value={booking.patientPhone}
              onChange={(e) => setBooking({ ...booking, patientPhone: e.target.value })}
              className="w-full bg-[#0b0f17] border border-gray-700 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Hospital Name"
              required
              value={booking.hospitalName}
              onChange={(e) => setBooking({ ...booking, hospitalName: e.target.value })}
              className="w-full bg-[#0b0f17] border border-gray-700 rounded-lg px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={booking.bloodGroup}
                onChange={(e) => setBooking({ ...booking, bloodGroup: e.target.value })}
                className="bg-[#0b0f17] border border-gray-700 rounded-lg px-3 py-2 text-sm"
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
                value={booking.unitsRequired}
                onChange={(e) => setBooking({ ...booking, unitsRequired: e.target.value })}
                className="bg-[#0b0f17] border border-gray-700 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <input
              type="date"
              required
              value={booking.requiredDate}
              onChange={(e) => setBooking({ ...booking, requiredDate: e.target.value })}
              className="w-full bg-[#0b0f17] border border-gray-700 rounded-lg px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full bg-red-600 hover:bg-red-700 font-medium py-2 rounded-lg transition"
            >
              Submit Booking
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
