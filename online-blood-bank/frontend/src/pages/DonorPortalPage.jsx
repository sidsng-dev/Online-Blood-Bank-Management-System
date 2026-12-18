import { useEffect, useState } from 'react';
import { AlertTriangle, CalendarDays, LogOut, Pencil, Save, Trash2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { BLOOD_GROUPS, formatBloodGroup, formatDate } from '../utils/formatters';

const EMPTY_PROFILE = {
  name: '',
  email: '',
  phone: '',
  bloodGroup: 'O_POS',
  city: '',
  dateOfBirth: '',
};

function toDateInput(value) {
  return value ? value.slice(0, 10) : '';
}

export default function DonorPortalPage() {
  const { logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(EMPTY_PROFILE);
  const [donations, setDonations] = useState([]);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadPortal = async () => {
    try {
      const [profileRes, donationsRes] = await Promise.all([
        axiosClient.get('/auth/me'),
        axiosClient.get('/donor/donations'),
      ]);
      setProfile(profileRes.data);
      setForm({ ...profileRes.data, dateOfBirth: toDateInput(profileRes.data.dateOfBirth) });
      setDonations(donationsRes.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load your donor account.');
    }
  };

  useEffect(() => {
    loadPortal();
  }, []);

  const saveProfile = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      const response = await axiosClient.patch('/auth/me', form);
      setProfile(response.data);
      setForm({ ...response.data, dateOfBirth: toDateInput(response.data.dateOfBirth) });
      updateUser(response.data);
      setEditing(false);
      setMessage('Your donor profile has been updated.');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update your profile.');
    }
  };

  const signOut = () => {
    logout();
    navigate('/login');
  };

  const deleteAccount = async (event) => {
    event.preventDefault();
    setDeleteError('');
    if (deleteConfirmation !== 'DELETE') {
      setDeleteError('Type DELETE to confirm account removal.');
      return;
    }

    try {
      await axiosClient.delete('/auth/me', { data: { password: deletePassword } });
      logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setDeleteError(err.response?.data?.error || 'Could not delete your account.');
    }
  };

  const closeDeleteDialog = () => {
    setDeleting(false);
    setDeletePassword('');
    setDeleteConfirmation('');
    setDeleteError('');
  };

  if (!profile && !error) {
    return <div className="panel p-8 text-sm text-[#77796f]">Loading donor account…</div>;
  }

  return (
    <div>
      <div className="page-heading">
        <div>
          <h1>My donor account</h1>
          <p>Manage your contact details and review recorded donations.</p>
        </div>
        <button type="button" onClick={signOut} className="secondary-button"><LogOut className="w-4 h-4" />Sign out</button>
      </div>

      {error && <div role="alert" className="mb-4 rounded-lg border border-[#eccdcd] bg-[#fff7f7] px-4 py-3 text-sm text-[#963030]">{error}</div>}
      {message && <div role="status" className="mb-4 rounded-lg border border-[#cfe0d4] bg-[#f4faf6] px-4 py-3 text-sm text-[#47745d]">{message}</div>}

      <section className="panel mb-5 p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-[#ecece6] pb-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#30312f]">Personal profile</h2>
            <p className="mt-1 text-xs text-[#85877f]">Your date of birth is private and is not shown in the public directory.</p>
          </div>
          {!editing && (
            <button type="button" onClick={() => setEditing(true)} className="secondary-button"><Pencil className="w-4 h-4" />Edit profile</button>
          )}
        </div>

        {editing ? (
          <form onSubmit={saveProfile} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs text-[#77796f]">Full name<input className="field mt-1" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label className="text-xs text-[#77796f]">Email<input className="field mt-1" required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <label className="text-xs text-[#77796f]">Phone<input className="field mt-1" required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
            <label className="text-xs text-[#77796f]">Blood group<select className="field mt-1" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>{BLOOD_GROUPS.map((group) => <option key={group} value={group}>{formatBloodGroup(group)}</option>)}</select></label>
            <label className="text-xs text-[#77796f]">City<input className="field mt-1" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></label>
            <label className="text-xs text-[#77796f]">Date of birth<input className="field mt-1" required type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} /></label>
            <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
              <button type="submit" className="primary-button"><Save className="w-4 h-4" />Save changes</button>
              <button type="button" onClick={() => { setEditing(false); setForm({ ...profile, dateOfBirth: toDateInput(profile.dateOfBirth) }); }} className="secondary-button"><X className="w-4 h-4" />Cancel</button>
            </div>
          </form>
        ) : profile ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['Name', profile.name],
              ['Email', profile.email],
              ['Phone', profile.phone],
              ['Blood group', formatBloodGroup(profile.bloodGroup)],
              ['City', profile.city],
              ['Date of birth', formatDate(profile.dateOfBirth)],
              ['Last recorded donation', profile.lastDonationDate ? formatDate(profile.lastDonationDate) : 'No date on file'],
            ].map(([label, value]) => <div key={label}><p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#96978f]">{label}</p><p className="mt-1 text-sm font-semibold text-[#343633]">{value}</p></div>)}
          </div>
        ) : null}
      </section>

      <section className="panel overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-[#dedfd8] px-5 py-4">
          <div><h2 className="font-serif text-xl font-bold text-[#30312f]">Donation history</h2><p className="mt-1 text-xs text-[#85877f]">Only donations recorded by the blood bank appear here.</p></div>
          <span className="text-xs text-[#85877f]">{donations.length} records</span>
        </div>
        {donations.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <CalendarDays className="mx-auto mb-3 h-6 w-6 text-[#b8b8b0]" />
            <p className="text-sm font-bold text-[#555750]">No donations recorded yet</p>
            <p className="mt-1 text-xs text-[#96978f]">After staff records a donation, its date and status will appear here.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Donation date</th><th>Blood group</th><th>Bag reference</th><th>Units donated</th><th>Current status</th></tr></thead>
              <tbody>{donations.map((donation) => (
                <tr key={donation.id}>
                  <td>{formatDate(donation.donationDate)}</td>
                  <td className="font-bold text-[#963030]">{formatBloodGroup(donation.bloodGroup)}</td>
                  <td className="font-mono text-[11px]">{donation.bagNumber}</td>
                  <td>{donation.donatedUnits}</td>
                  <td>{donation.status}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-5 rounded-xl border border-[#eccdcd] bg-[#fffafa] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#963030]" />
          <div className="flex-1">
            <h2 className="font-serif text-lg font-bold text-[#603434]">Delete donor account</h2>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-[#77716d]">This permanently removes your login and donor profile. Blood-bank records remain for stock and traceability, but will be unlinked from your account and your contact details removed.</p>
            <button type="button" onClick={() => { setDeleting(true); setDeleteError(''); }} className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#d6a5a5] px-3 py-2 text-xs font-bold text-[#963030] hover:bg-[#fdf0f0]">
              <Trash2 className="h-4 w-4" />Delete my account
            </button>
          </div>
        </div>
      </section>

      {deleting && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={deleteAccount} role="dialog" aria-modal="true" aria-labelledby="delete-account-title" className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 id="delete-account-title" className="font-serif text-xl font-bold text-[#603434]">Permanently delete account?</h2>
                <p className="mt-1 text-xs leading-5 text-[#77716d]">This cannot be undone. Your donation records will be retained without your account or contact details.</p>
              </div>
              <button type="button" aria-label="Close delete account dialog" onClick={closeDeleteDialog} className="rounded p-1 text-[#77796f] hover:bg-[#f2f2ed]"><X className="h-4 w-4" /></button>
            </div>
            {deleteError && <p role="alert" className="mb-3 rounded-lg bg-[#fff1f1] px-3 py-2 text-xs text-[#963030]">{deleteError}</p>}
            <label className="mb-3 block text-xs text-[#77796f]">Confirm your password
              <input autoComplete="current-password" className="field mt-1" required type="password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} />
            </label>
            <label className="mb-5 block text-xs text-[#77796f]">Type DELETE to continue
              <input className="field mt-1" required value={deleteConfirmation} onChange={(e) => setDeleteConfirmation(e.target.value)} />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={closeDeleteDialog} className="secondary-button">Cancel</button>
              <button type="submit" disabled={deleteConfirmation !== 'DELETE' || !deletePassword} className="inline-flex items-center gap-2 rounded-lg bg-[#963030] px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"><Trash2 className="h-4 w-4" />Delete permanently</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
