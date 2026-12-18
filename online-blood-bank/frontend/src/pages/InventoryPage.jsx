import { useEffect, useState } from 'react';
import { AlertCircle, Check, Download, History, PackageCheck, Search, X } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { BLOOD_GROUPS, formatBloodGroup, formatDate, getDaysUntil } from '../utils/formatters';

const LOW_STOCK_THRESHOLD = 3;
const INITIAL_FORM = {
  bagNumber: '',
  bloodGroup: 'O_POS',
  units: 1,
  storageArea: 'Main Bank - Fridge A1',
  storageDate: new Date().toISOString().split('T')[0],
  donationDate: new Date().toISOString().split('T')[0],
  donorId: '',
  donorName: '',
  donorContact: '',
};

export default function InventoryPage() {
  const { user } = useAuth();
  const [deposits, setDeposits] = useState([]);
  const [donors, setDonors] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [error, setError] = useState('');
  const [form, setForm] = useState(INITIAL_FORM);

  const loadAll = async () => {
    try {
      const [depositRes, bookingRes, logRes, donorRes] = await Promise.all([
        axiosClient.get('/deposits'),
        axiosClient.get('/bookings'),
        axiosClient.get('/audit-logs'),
        axiosClient.get('/donors'),
      ]);
      setDeposits(depositRes.data);
      setBookings(bookingRes.data);
      setAuditLogs(logRes.data);
      setDonors(donorRes.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load depository data.');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const addDeposit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await axiosClient.post('/deposits', form);
      setForm({ ...INITIAL_FORM, bagNumber: '' });
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add deposit.');
    }
  };

  const updateBooking = async (id, status) => {
    setError('');
    try {
      await axiosClient.patch(`/bookings/${id}/status`, { status });
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update booking.');
    }
  };

  const exportCsv = async () => {
    try {
      const res = await axiosClient.get('/deposits/export/csv', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'blood-depository-report.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setError('Failed to export CSV report.');
    }
  };

  const statusBadge = (status) => {
    const styles = {
      AVAILABLE: 'bg-[#edf5f0] text-[#47745d]',
      USED: 'bg-[#efefeb] text-[#77796f]',
      EXPIRED: 'bg-[#f8ecec] text-[#963030]',
      PENDING: 'bg-[#f6f0dd] text-[#806a3f]',
      APPROVED: 'bg-[#edf5f0] text-[#47745d]',
      REJECTED: 'bg-[#f8ecec] text-[#963030]',
    };
    return <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${styles[status] || styles.USED}`}>{status}</span>;
  };

  const availableByGroup = BLOOD_GROUPS.map((bloodGroup) => {
    const units = deposits.filter((deposit) => deposit.bloodGroup === bloodGroup && deposit.status === 'AVAILABLE').reduce((sum, deposit) => sum + deposit.units, 0);
    return { bloodGroup, units, isLow: units < LOW_STOCK_THRESHOLD };
  });
  const maxUnits = Math.max(1, ...availableByGroup.map((group) => group.units));

  const filteredDeposits = deposits.filter((deposit) => {
    const matchesStatus = statusFilter === 'ALL' || deposit.status === statusFilter;
    const query = searchTerm.toLowerCase();
    const matchesQuery = !query || deposit.bagNumber.toLowerCase().includes(query) || deposit.storageArea.toLowerCase().includes(query) || (deposit.donorName || '').toLowerCase().includes(query) || formatBloodGroup(deposit.bloodGroup).toLowerCase().includes(query);
    return matchesStatus && matchesQuery;
  });

  return (
    <div>
      <div className="page-heading">
        <div>
          <h1>{user?.role === 'ADMIN' ? 'Administrator workspace' : 'Central depository'}</h1>
          <p>{user?.role === 'ADMIN' ? 'System-wide inventory, request approvals and audit oversight.' : 'Record donations, review patient requests and monitor available stock.'}</p>
        </div>
        <button type="button" onClick={exportCsv} className="secondary-button"><Download className="w-4 h-4" />Export CSV</button>
      </div>

      {error && <div className="mb-5 rounded-lg border border-[#eccdcd] bg-[#fff7f7] px-4 py-3 text-xs text-[#963030]">{error}</div>}

      <section className="panel mb-5 p-5">
        <div className="mb-4 flex items-center justify-between"><h2 className="section-title">Available stock</h2><span className="text-[11px] text-[#96978f]">Low at fewer than {LOW_STOCK_THRESHOLD} units</span></div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {availableByGroup.map((group) => (
            <div key={group.bloodGroup} className="border-l-2 border-[#dedfd8] px-3 py-1">
              <div className="flex items-center justify-between"><span className="font-serif text-xl font-bold text-[#963030]">{formatBloodGroup(group.bloodGroup)}</span>{group.isLow ? <span className="flex items-center gap-1 text-[10px] font-bold text-[#96783f]"><AlertCircle className="w-3 h-3" />Low</span> : <span className="text-xs font-bold text-[#555750]">{group.units}u</span>}</div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#ecece6]"><div className={`h-full rounded-full ${group.isLow ? 'bg-[#c49a49]' : 'bg-[#b93535]'}`} style={{ width: `${Math.min(100, Math.round(group.units / maxUnits * 100))}%` }} /></div>
            </div>
          ))}
        </div>
      </section>

      <form onSubmit={addDeposit} className="panel mb-5 p-5">
        <h2 className="section-title mb-1">Log new deposit</h2>
        <p className="mb-4 text-xs text-[#85877f]">Donor profiles are not stock. Record each screened blood bag here to add units to availability.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input className="field" required placeholder="Bag ID" value={form.bagNumber} onChange={(e) => setForm({ ...form, bagNumber: e.target.value })} />
          <select className="field" value={form.donorId} onChange={(e) => {
            const donor = donors.find((item) => String(item.id) === e.target.value);
            setForm({
              ...form,
              donorId: e.target.value,
              donorName: donor?.name || '',
              donorContact: donor?.phone || '',
              bloodGroup: donor?.bloodGroup || form.bloodGroup,
            });
          }}>
            <option value="">Walk-in / no donor profile</option>
            {donors.map((donor) => <option key={donor.id} value={donor.id}>{donor.name} · {formatBloodGroup(donor.bloodGroup)}</option>)}
          </select>
          <select className="field" disabled={Boolean(form.donorId)} value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>{BLOOD_GROUPS.map((group) => <option key={group} value={group}>{formatBloodGroup(group)}</option>)}</select>
          <input className="field" required type="number" min="1" value={form.units} onChange={(e) => setForm({ ...form, units: e.target.value })} />
          <input className="field" required placeholder="Storage area" value={form.storageArea} onChange={(e) => setForm({ ...form, storageArea: e.target.value })} />
          <input className="field" required type="date" value={form.storageDate} onChange={(e) => setForm({ ...form, storageDate: e.target.value })} />
          <input className="field" required type="date" aria-label="Donation date" value={form.donationDate} onChange={(e) => setForm({ ...form, donationDate: e.target.value })} />
          {!form.donorId && (
            <>
              <input className="field" placeholder="Walk-in donor name (optional)" value={form.donorName} onChange={(e) => setForm({ ...form, donorName: e.target.value })} />
              <input className="field" type="tel" placeholder="Walk-in donor contact (optional)" value={form.donorContact} onChange={(e) => setForm({ ...form, donorContact: e.target.value })} />
            </>
          )}
          <button type="submit" className="primary-button">Add deposit</button>
        </div>
      </form>

      <section className="panel mb-5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dedfd8] px-5 py-4">
          <div className="flex items-center gap-2"><PackageCheck className="w-4 h-4 text-[#b93535]" /><h2 className="text-sm font-bold">Stored deposits <span className="ml-1 text-[#96978f]">({filteredDeposits.length})</span></h2></div>
          <div className="flex gap-2">
            <div className="relative"><Search className="absolute left-3 top-1/2 w-3.5 h-3.5 -translate-y-1/2 text-[#aaa]" /><input className="field !min-h-9 !w-52 pl-8 !text-xs" placeholder="Search deposits" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
            <select className="field !min-h-9 !w-auto !text-xs" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="ALL">All status</option><option value="AVAILABLE">Available</option><option value="USED">Used</option><option value="EXPIRED">Expired</option></select>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Bag ID</th><th>Group</th><th>Units</th><th>Storage</th><th>Stored on</th><th>Expiry</th><th>Donor</th><th>Status</th></tr></thead>
            <tbody>{filteredDeposits.map((deposit) => { const daysLeft = getDaysUntil(deposit.expiryDate); return (
              <tr key={deposit.id}><td className="font-mono text-[11px]">{deposit.bagNumber}</td><td className="font-bold text-[#963030]">{formatBloodGroup(deposit.bloodGroup)}</td><td>{deposit.units}</td><td>{deposit.storageArea}</td><td>{formatDate(deposit.storageDate)}</td><td>{formatDate(deposit.expiryDate)} {daysLeft !== null && daysLeft <= 5 && deposit.status === 'AVAILABLE' && <span className="ml-2 text-[10px] font-bold text-[#96783f]">{daysLeft > 0 ? `${daysLeft}d` : 'Due'}</span>}</td><td>{deposit.donorName || '—'}</td><td>{statusBadge(deposit.status)}</td></tr>
            ); })}</tbody>
          </table>
        </div>
      </section>

      <section className="panel mb-5 overflow-hidden">
        <div className="border-b border-[#dedfd8] px-5 py-4"><h2 className="text-sm font-bold">Patient bookings <span className="ml-1 text-[#96978f]">({bookings.length})</span></h2></div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Patient</th><th>Contact</th><th>Hospital</th><th>Request</th><th>Needed by</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>{bookings.map((booking) => (
              <tr key={booking.id}><td>{booking.patientName}</td><td>{booking.patientPhone}</td><td>{booking.hospitalName}</td><td className="font-bold text-[#963030]">{formatBloodGroup(booking.bloodGroup)} · {booking.unitsRequired}u</td><td>{formatDate(booking.requiredDate)}</td><td>{statusBadge(booking.status)}</td><td>{booking.status === 'PENDING' ? <div className="flex gap-1.5"><button type="button" onClick={() => updateBooking(booking.id, 'APPROVED')} title="Approve" className="grid h-8 w-8 place-items-center rounded-lg border border-[#cfe0d4] text-[#47745d] hover:bg-[#edf5f0]"><Check className="w-4 h-4" /></button><button type="button" onClick={() => updateBooking(booking.id, 'REJECTED')} title="Reject" className="grid h-8 w-8 place-items-center rounded-lg border border-[#eccdcd] text-[#963030] hover:bg-[#f8ecec]"><X className="w-4 h-4" /></button></div> : <span className="text-[#aaa]">—</span>}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      <section className="panel p-5">
        <div className="mb-4 flex items-center gap-2"><History className="w-4 h-4 text-[#b93535]" /><h2 className="text-sm font-bold">Audit trail</h2></div>
        <div className="max-h-64 space-y-2 overflow-y-auto">{auditLogs.length === 0 ? <p className="text-xs text-[#96978f]">No audit entries recorded.</p> : auditLogs.map((log) => (
          <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ecece6] py-3 text-xs"><div><span className="mr-2 font-mono text-[10px] font-bold text-[#963030]">{log.action}</span><span className="text-[#555750]">{log.details}</span></div><span className="text-[10px] text-[#96978f]">{log.user ? `${log.user.name} (${log.user.role})` : 'System'} · {formatDate(log.createdAt)}</span></div>
        ))}</div>
      </section>
    </div>
  );
}
