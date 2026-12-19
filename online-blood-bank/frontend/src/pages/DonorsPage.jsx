import { useCallback, useEffect, useState } from 'react';
import { MapPin, Phone, CheckCircle, Clock, UserPlus, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { BLOOD_GROUPS, formatBloodGroup, formatDate } from '../utils/formatters';

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  password: '',
  bloodGroup: 'O_POS',
  city: '',
  dateOfBirth: '',
};

export default function DonorsPage() {
  const { user } = useAuth();
  const canViewDonors = user?.role === 'ADMIN' || user?.role === 'STAFF';
  const canVerifyPhones = user?.role === 'ADMIN';
  const [donors, setDonors] = useState([]);
  const [filterGroup, setFilterGroup] = useState('');
  const [filterCity, setFilterCity] = useState('');
  const [showRegister, setShowRegister] = useState(() => !user);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const canEditDonors = canViewDonors;

  const loadDonors = useCallback(async () => {
    if (!canViewDonors) return;
    try {
      const params = {};
      if (filterGroup) params.bloodGroup = filterGroup;
      if (filterCity) params.city = filterCity;
      const res = await axiosClient.get('/donors', { params });
      setDonors(res.data);
    } catch {
      setMsg('Could not load the donor directory.');
    }
  }, [canViewDonors, filterGroup, filterCity]);

  useEffect(() => {
    loadDonors();
  }, [loadDonors]);

  const handleRegisterDonor = async (event) => {
    event.preventDefault();
    try {
      await axiosClient.post('/auth/register', { ...form, role: 'DONOR' });
      setMsg(canViewDonors
        ? 'Donor profile created and added to the directory.'
        : 'Donor account created. Sign in to manage your profile.');
      setShowRegister(false);
      setForm(EMPTY_FORM);
      if (canViewDonors) loadDonors();
    } catch (err) {
      setMsg(err.response?.data?.error || 'Registration failed.');
    }
  };

  const startEditing = (donor) => {
    setEditingId(donor.id);
    setEditForm({
      name: donor.name,
      phone: donor.phone || '',
      bloodGroup: donor.bloodGroup,
      city: donor.city,
    });
  };

  const saveDonor = async (event) => {
    event.preventDefault();
    try {
      const updates = { ...editForm };
      if (!updates.phone) delete updates.phone;
      await axiosClient.patch(`/donors/${editingId}`, updates);
      setMsg('Donor profile updated.');
      setEditingId(null);
      setEditForm(null);
      loadDonors();
    } catch (err) {
      setMsg(err.response?.data?.error || 'Could not update donor profile.');
    }
  };

  const togglePhoneVerification = async (donor) => {
    try {
      await axiosClient.patch(`/donors/${donor.id}/phone-verification`, {
        phoneVerified: !donor.phoneVerified,
      });
      setMsg(donor.phoneVerified ? 'Phone verification removed.' : 'Phone number marked as verified.');
      loadDonors();
    } catch (err) {
      setMsg(err.response?.data?.error || 'Could not update phone verification.');
    }
  };

  return (
    <div>
      <div className="page-heading">
        <div>
          <h1>{canViewDonors ? 'Donor records' : 'Donor registration'}</h1>
          <p>{canViewDonors
            ? 'Private donor records for authorised staff. Phone numbers are hidden until an administrator verifies them; donation dates are recorded by staff.'
            : 'Donor contact details are private and available only to authorised blood-bank staff.'}</p>
        </div>
        {canViewDonors && (
          <button
          type="button"
          onClick={() => setShowRegister(!showRegister)}
          className={showRegister ? 'secondary-button' : 'primary-button'}
          >
            {showRegister ? <X className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            {showRegister ? 'Close' : 'Register donor'}
          </button>
        )}
      </div>

      {msg && (
        <div className="mb-4 border border-[#d8d9d1] bg-white px-4 py-3 text-sm text-[#555750] rounded-xl">
          {msg}
        </div>
      )}

      {showRegister && (!user || canViewDonors) && (
        <form onSubmit={handleRegisterDonor} className="panel mb-5 p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input className="field" type="text" required placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="field" type="email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input className="field" type="tel" required placeholder="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <input className="field" type="password" required minLength="8" placeholder="Password (at least 8 characters)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <select className="field" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>
              {BLOOD_GROUPS.map((group) => <option key={group} value={group}>{formatBloodGroup(group)}</option>)}
            </select>
            <input className="field" type="text" required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            <label className="text-xs text-[#77796f]">Date of birth
              <input className="field mt-1" required type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
            </label>
            <button type="submit" className="primary-button">{user ? 'Save profile' : 'Create donor account'}</button>
          </div>
        </form>
      )}

      {canViewDonors && <div className="panel mb-5 flex flex-wrap gap-3 p-4">
        <select className="field !w-auto min-w-44" value={filterGroup} onChange={(e) => setFilterGroup(e.target.value)}>
          <option value="">All blood groups</option>
          {BLOOD_GROUPS.map((group) => <option key={group} value={group}>{formatBloodGroup(group)}</option>)}
        </select>
        <input className="field !w-auto min-w-52" type="text" placeholder="Search city" value={filterCity} onChange={(e) => setFilterCity(e.target.value)} />
        <span className="ml-auto self-center text-xs text-[#85877f]">{donors.length} records</span>
      </div>}

      {canViewDonors && <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {donors.map((donor) => (
          <article key={donor.id} className="panel p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#9a9b94]">Blood group</p>
                <p className="mt-1 font-serif text-4xl font-bold text-[#b93535]">{formatBloodGroup(donor.bloodGroup)}</p>
              </div>
              {donor.isEligible === true ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#edf5f0] px-2.5 py-1 text-[10px] font-bold text-[#47745d]">
                  <CheckCircle className="w-3 h-3" /> Cooldown clear
                </span>
              ) : donor.isEligible === false ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f7f1df] px-2.5 py-1 text-[10px] font-bold text-[#8a7041]">
                  <Clock className="w-3 h-3" /> Cooldown
                </span>
              ) : (
                <span className="rounded-full bg-[#efefeb] px-2.5 py-1 text-[10px] font-bold text-[#77796f]">
                  History needed
                </span>
              )}
            </div>

            <div className="mt-5 border-t border-[#ecece6] pt-4">
              <h2 className="text-base font-bold text-[#343633]">{donor.name}</h2>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-[#77796f]"><MapPin className="w-3.5 h-3.5" />{donor.city || 'Location not specified'}</p>
              <p className="mt-2 text-[11px] text-[#9a9b94]">Last donated: {donor.lastDonationDate ? formatDate(donor.lastDonationDate) : 'No date on file'}</p>
            </div>

            <div className="mt-4 flex gap-2">
              {donor.phone ? (
                <a href={`tel:${donor.phone}`} className="secondary-button min-w-0 flex-1">
                  <Phone className="w-3.5 h-3.5 text-[#b93535]" /> {donor.phone}
                </a>
              ) : (
                <span className="secondary-button min-w-0 flex-1 text-[#85877f]">Phone not verified</span>
              )}
              {canVerifyPhones && (
                <button type="button" onClick={() => togglePhoneVerification(donor)} className="secondary-button">
                  {donor.phoneVerified ? 'Revoke verification' : 'Mark phone verified'}
                </button>
              )}
              {canEditDonors && (
                <button type="button" onClick={() => startEditing(donor)} className="secondary-button" aria-label={`Edit ${donor.name}`}>
                  Edit
                </button>
              )}
            </div>
            {editingId === donor.id && editForm && (
              <form onSubmit={saveDonor} className="mt-4 space-y-2 border-t border-[#ecece6] pt-4">
                <input className="field" required placeholder="Name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                <input className="field" type="tel" placeholder="Phone (optional; changing it resets verification)" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
                <select className="field" value={editForm.bloodGroup} onChange={(e) => setEditForm({ ...editForm, bloodGroup: e.target.value })}>{BLOOD_GROUPS.map((group) => <option key={group} value={group}>{formatBloodGroup(group)}</option>)}</select>
                <input className="field" required placeholder="City" value={editForm.city} onChange={(e) => setEditForm({ ...editForm, city: e.target.value })} />
                <div className="flex gap-2">
                  <button type="submit" className="primary-button">Save</button>
                  <button type="button" onClick={() => { setEditingId(null); setEditForm(null); }} className="secondary-button">Cancel</button>
                </div>
              </form>
            )}
          </article>
        ))}
      </div>}

      {canViewDonors && donors.length === 0 && (
        <div className="panel donor-empty-state" aria-live="polite">
          <div className="donor-empty-icon"><UserPlus className="h-5 w-5" /></div>
          <h2>{filterGroup || filterCity ? 'No donors match these filters' : 'No donor profiles are listed yet'}</h2>
          <p>{filterGroup || filterCity
            ? 'Try another blood group or city, or clear the filters to see the full directory.'
            : 'A profile appears here once its blood group, city and contact details are complete.'}</p>
          {filterGroup || filterCity ? (
            <button type="button" onClick={() => { setFilterGroup(''); setFilterCity(''); }} className="secondary-button">Clear filters</button>
          ) : (
            <button type="button" onClick={() => setShowRegister(true)} className="primary-button">Add a donor profile</button>
          )}
        </div>
      )}
      {!canViewDonors && user?.role === 'DONOR' && (
        <div className="panel p-5 text-sm text-[#686a62]">
          Your donor record is private. <Link className="font-bold text-[#963030]" to="/donor">Open your donor account</Link>.
        </div>
      )}
    </div>
  );
}
