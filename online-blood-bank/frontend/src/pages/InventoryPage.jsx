import React, { useEffect, useState } from 'react';
import { Plus, Check, X, PackageCheck } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { BLOOD_GROUPS, formatBloodGroup, formatDate } from '../utils/formatters';

export default function InventoryPage() {
  const [deposits, setDeposits] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    bagNumber: '',
    bloodGroup: 'O_POS',
    units: 1,
    storageArea: 'Main Bank - Fridge A1',
    storageDate: new Date().toISOString().split('T')[0],
    donorName: '',
    donorContact: '',
  });

  const loadAll = async () => {
    try {
      const [depRes, bookRes] = await Promise.all([
        axiosClient.get('/deposits'),
        axiosClient.get('/bookings'),
      ]);
      setDeposits(depRes.data);
      setBookings(bookRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAddDeposit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await axiosClient.post('/deposits', form);
      setForm({ ...form, bagNumber: '', donorName: '', donorContact: '' });
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add deposit');
    }
  };

  const handleBookingAction = async (id, status) => {
    setError('');
    try {
      await axiosClient.patch(`/bookings/${id}/status`, { status });
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update booking');
    }
  };

  const statusBadge = (status) => {
    const styles = {
      AVAILABLE: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
      USED: 'bg-gray-700/40 text-gray-400 border-gray-600/30',
      EXPIRED: 'bg-red-500/15 text-red-400 border-red-500/30',
      PENDING: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
      APPROVED: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
      REJECTED: 'bg-red-500/15 text-red-400 border-red-500/30',
    };
    return (
      <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${styles[status] || styles.USED}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Central Depository & Booking Approvals</h1>
        <p className="text-sm text-gray-400">
          Log incoming blood deposits, monitor storage units & expiry dates, and approve patient requests.
        </p>
      </div>

      {error && (
        <div className="bg-red-500/15 border border-red-500/40 text-red-300 px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* Add Deposit Form */}
      <form
        onSubmit={handleAddDeposit}
        className="bg-[#11151f] border border-gray-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
      >
        <input
          type="text"
          placeholder="Bag ID (BAG-1004)"
          required
          value={form.bagNumber}
          onChange={(e) => setForm({ ...form, bagNumber: e.target.value })}
          className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-red-500"
        />
        <select
          value={form.bloodGroup}
          onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
          className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-red-500"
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
          value={form.units}
          onChange={(e) => setForm({ ...form, units: e.target.value })}
          className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-red-500"
        />
        <input
          type="text"
          placeholder="Storage Area"
          required
          value={form.storageArea}
          onChange={(e) => setForm({ ...form, storageArea: e.target.value })}
          className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-red-500"
        />
        <input
          type="date"
          required
          value={form.storageDate}
          onChange={(e) => setForm({ ...form, storageDate: e.target.value })}
          className="bg-[#0b0f17] border border-gray-700 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-red-500"
        />
        <button
          type="submit"
          className="flex items-center justify-center gap-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl px-4 py-2 text-sm font-medium transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Deposit
        </button>
      </form>

      {/* Blood Deposits Table */}
      <div className="bg-[#11151f] border border-gray-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-800 flex items-center gap-2">
          <PackageCheck className="w-4 h-4 text-red-400" />
          <h2 className="font-semibold text-sm text-white">Stored Blood Deposits ({deposits.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0b0f17]/60 border-b border-gray-800 text-gray-400 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Bag ID</th>
                <th className="px-5 py-3">Blood Group</th>
                <th className="px-5 py-3">Units</th>
                <th className="px-5 py-3">Storage Area</th>
                <th className="px-5 py-3">Storage Date</th>
                <th className="px-5 py-3">Expiry Date</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {deposits.map((d) => (
                <tr key={d.id} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-3 font-mono text-gray-200">{d.bagNumber}</td>
                  <td className="px-5 py-3 font-bold text-red-400">{formatBloodGroup(d.bloodGroup)}</td>
                  <td className="px-5 py-3">{d.units}</td>
                  <td className="px-5 py-3 text-gray-300">{d.storageArea}</td>
                  <td className="px-5 py-3 text-gray-400">{formatDate(d.storageDate)}</td>
                  <td className="px-5 py-3 text-gray-400">{formatDate(d.expiryDate)}</td>
                  <td className="px-5 py-3">{statusBadge(d.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Patient Bookings Approval Table */}
      <div className="bg-[#11151f] border border-gray-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-800">
          <h2 className="font-semibold text-sm text-white">Patient Blood Bookings ({bookings.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0b0f17]/60 border-b border-gray-800 text-gray-400 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Patient</th>
                <th className="px-5 py-3">Contact</th>
                <th className="px-5 py-3">Hospital</th>
                <th className="px-5 py-3">Group & Units</th>
                <th className="px-5 py-3">Needed By</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-3 font-medium text-white">{b.patientName}</td>
                  <td className="px-5 py-3 text-gray-300">{b.patientPhone}</td>
                  <td className="px-5 py-3 text-gray-300">{b.hospitalName}</td>
                  <td className="px-5 py-3 font-semibold text-red-400">
                    {formatBloodGroup(b.bloodGroup)} • {b.unitsRequired} u
                  </td>
                  <td className="px-5 py-3 text-gray-400">{formatDate(b.requiredDate)}</td>
                  <td className="px-5 py-3">{statusBadge(b.status)}</td>
                  <td className="px-5 py-3">
                    {b.status === 'PENDING' ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleBookingAction(b.id, 'APPROVED')}
                          className="p-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 cursor-pointer"
                          title="Approve & Deduct Stock"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleBookingAction(b.id, 'REJECTED')}
                          className="p-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/30 text-red-400 cursor-pointer"
                          title="Reject"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-500">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
