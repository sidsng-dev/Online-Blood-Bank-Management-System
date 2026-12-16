import React, { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import { BLOOD_GROUPS, formatBloodGroup, formatDate } from '../utils/formatters';

export default function InventoryPage() {
  const [deposits, setDeposits] = useState([]);
  const [form, setForm] = useState({
    bagNumber: '',
    bloodGroup: 'O_POS',
    units: 1,
    storageArea: 'Main Bank - Fridge A1',
    storageDate: new Date().toISOString().split('T')[0],
    donorName: '',
    donorContact: '',
  });

  const loadDeposits = async () => {
    const res = await axiosClient.get('/deposits');
    setDeposits(res.data);
  };

  useEffect(() => {
    loadDeposits();
  }, []);

  const handleAddDeposit = async (e) => {
    e.preventDefault();
    await axiosClient.post('/deposits', form);
    setForm({ ...form, bagNumber: '', donorName: '', donorContact: '' });
    loadDeposits();
  };

  return (
    <div className="min-h-screen bg-[#0b0f17] text-gray-100 p-6 max-w-6xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-red-400">Central Depository & Storage Monitor</h1>

      <form onSubmit={handleAddDeposit} className="bg-[#11151f] border border-gray-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input
          type="text"
          placeholder="Bag ID (e.g., BAG-1004)"
          required
          value={form.bagNumber}
          onChange={(e) => setForm({ ...form, bagNumber: e.target.value })}
          className="bg-[#0b0f17] border border-gray-700 rounded-lg px-3 py-2 text-sm"
        />
        <select
          value={form.bloodGroup}
          onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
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
          value={form.units}
          onChange={(e) => setForm({ ...form, units: e.target.value })}
          className="bg-[#0b0f17] border border-gray-700 rounded-lg px-3 py-2 text-sm"
        />
        <input
          type="text"
          placeholder="Storage Area"
          required
          value={form.storageArea}
          onChange={(e) => setForm({ ...form, storageArea: e.target.value })}
          className="bg-[#0b0f17] border border-gray-700 rounded-lg px-3 py-2 text-sm"
        />
        <input
          type="date"
          required
          value={form.storageDate}
          onChange={(e) => setForm({ ...form, storageDate: e.target.value })}
          className="bg-[#0b0f17] border border-gray-700 rounded-lg px-3 py-2 text-sm"
        />
        <button type="submit" className="bg-red-600 hover:bg-red-700 rounded-lg px-4 py-2 text-sm font-medium">
          + Log Blood Deposit
        </button>
      </form>

      <div className="overflow-x-auto bg-[#11151f] border border-gray-800 rounded-xl">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-800 text-gray-400">
            <tr>
              <th className="p-3">Bag ID</th>
              <th className="p-3">Group</th>
              <th className="p-3">Units</th>
              <th className="p-3">Storage Area</th>
              <th className="p-3">Stored On</th>
              <th className="p-3">Expires On</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {deposits.map((d) => (
              <tr key={d.id} className="border-b border-gray-800/60">
                <td className="p-3 font-mono">{d.bagNumber}</td>
                <td className="p-3 font-bold text-red-400">{formatBloodGroup(d.bloodGroup)}</td>
                <td className="p-3">{d.units}</td>
                <td className="p-3">{d.storageArea}</td>
                <td className="p-3">{formatDate(d.storageDate)}</td>
                <td className="p-3">{formatDate(d.expiryDate)}</td>
                <td className="p-3">{d.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
