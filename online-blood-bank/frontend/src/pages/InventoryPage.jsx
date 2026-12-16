import React, { useEffect, useState } from 'react';
import { Plus, Check, X, PackageCheck, Search, Clock } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { BLOOD_GROUPS, formatBloodGroup, formatDate, getDaysUntil } from '../utils/formatters';

export default function InventoryPage() {
  const [deposits, setDeposits] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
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
      <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${styles[status] || styles.USED}`}>
        {status}
      </span>
    );
  };

  const filteredDeposits = deposits.filter((d) => {
    const matchesStatus = statusFilter === 'ALL' || d.status === statusFilter;
    const q = searchTerm.toLowerCase();
    const matchesQuery =
      !q ||
      d.bagNumber.toLowerCase().includes(q) ||
      d.storageArea.toLowerCase().includes(q) ||
      formatBloodGroup(d.bloodGroup).toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-white">Central Depository & Booking Approvals</h1>
        <p className="text-xs text-gray-400 mt-0.5">
          Add blood deposits, monitor refrigerator storage & shelf life, and approve patient bookings.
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
        className="bg-[#11151f] border border-gray-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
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
          className="flex items-center justify-center gap-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl px-4 py-2 text-sm font-semibold transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Deposit
        </button>
      </form>

      {/* Blood Deposits Table */}
      <div className="bg-[#11151f] border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <PackageCheck className="w-4 h-4 text-red-400" />
            <h2 className="font-semibold text-sm text-white">
              Stored Blood Deposits ({filteredDeposits.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search bag, fridge, group..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-[#0b0f17] border border-gray-700 rounded-lg pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-red-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-[#0b0f17] border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-red-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="USED">Used</option>
              <option value="EXPIRED">Expired</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0b0f17]/70 border-b border-gray-800 text-gray-400 text-[11px] uppercase">
              <tr>
                <th className="px-4 py-2.5">Bag ID</th>
                <th className="px-4 py-2.5">Group</th>
                <th className="px-4 py-2.5">Units</th>
                <th className="px-4 py-2.5">Storage Area</th>
                <th className="px-4 py-2.5">Stored On</th>
                <th className="px-4 py-2.5">Expiry & Shelf Life</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {filteredDeposits.map((d) => {
                const daysLeft = getDaysUntil(d.expiryDate);
                return (
                  <tr key={d.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-mono text-xs text-gray-200">{d.bagNumber}</td>
                    <td className="px-4 py-3 font-bold text-red-400">{formatBloodGroup(d.bloodGroup)}</td>
                    <td className="px-4 py-3 font-medium">{d.units}</td>
                    <td className="px-4 py-3 text-gray-300 text-xs">{d.storageArea}</td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{formatDate(d.storageDate)}</td>
                    <td className="px-4 py-3 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-gray-300">{formatDate(d.expiryDate)}</span>
                        {d.status === 'AVAILABLE' && daysLeft !== null && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium ${
                              daysLeft <= 5
                                ? 'bg-amber-500/15 text-amber-400'
                                : 'bg-gray-800 text-gray-400'
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            {daysLeft > 0 ? `${daysLeft}d left` : 'Due'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">{statusBadge(d.status)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Patient Bookings Approval Table */}
      <div className="bg-[#11151f] border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-800">
          <h2 className="font-semibold text-sm text-white">Patient Blood Bookings ({bookings.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0b0f17]/70 border-b border-gray-800 text-gray-400 text-[11px] uppercase">
              <tr>
                <th className="px-4 py-2.5">Patient</th>
                <th className="px-4 py-2.5">Contact</th>
                <th className="px-4 py-2.5">Hospital</th>
                <th className="px-4 py-2.5">Group & Units</th>
                <th className="px-4 py-2.5">Needed By</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-medium text-white text-xs">{b.patientName}</td>
                  <td className="px-4 py-3 text-gray-300 text-xs">{b.patientPhone}</td>
                  <td className="px-4 py-3 text-gray-300 text-xs">{b.hospitalName}</td>
                  <td className="px-4 py-3 font-semibold text-red-400 text-xs">
                    {formatBloodGroup(b.bloodGroup)} • {b.unitsRequired} u
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{formatDate(b.requiredDate)}</td>
                  <td className="px-4 py-3">{statusBadge(b.status)}</td>
                  <td className="px-4 py-3">
                    {b.status === 'PENDING' ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleBookingAction(b.id, 'APPROVED')}
                          className="p-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 cursor-pointer"
                          title="Approve & Deduct Stock"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleBookingAction(b.id, 'REJECTED')}
                          className="p-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/30 text-red-400 cursor-pointer"
                          title="Reject"
                        >
                          <X className="w-3.5 h-3.5" />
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
