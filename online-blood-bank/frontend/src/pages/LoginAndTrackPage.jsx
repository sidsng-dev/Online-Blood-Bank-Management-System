import { useState } from 'react';
import { Lock, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axiosClient from '../api/axiosClient';
import { formatBloodGroup, formatDate } from '../utils/formatters';

export default function LoginAndTrackPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'STAFF',
    staffRegistrationCode: '',
  });
  const [authError, setAuthError] = useState('');
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupError, setLookupError] = useState('');
  const [bookings, setBookings] = useState([]);

  const submitAuth = async (event) => {
    event.preventDefault();
    setAuthError('');
    try {
      if (isRegister) await register(authForm);
      else await login(authForm.email, authForm.password);
      navigate('/inventory');
    } catch (err) {
      setAuthError(err.response?.data?.error || 'Authentication failed.');
    }
  };

  const lookupBooking = async (event) => {
    event.preventDefault();
    setLookupError('');
    try {
      const res = await axiosClient.get('/bookings/lookup', { params: { query: lookupQuery } });
      setBookings(res.data);
      if (!res.data.length) setLookupError('No booking matched that reference.');
    } catch (err) {
      setLookupError(err.response?.data?.error || 'Could not check booking status.');
    }
  };

  return (
    <div>
      <div className="page-heading"><div><h1>Account & tracking</h1><p>Staff access and patient booking status.</p></div></div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="panel p-6">
          <div className="mb-5 flex items-center gap-2 border-b border-[#ecece6] pb-4"><Lock className="w-4 h-4 text-[#b93535]" /><h2 className="font-serif text-xl font-bold">{isRegister ? 'Create staff account' : 'Staff sign in'}</h2></div>
          {authError && <div className="mb-4 rounded-lg border border-[#eccdcd] bg-[#fff7f7] px-3 py-2 text-xs text-[#963030]">{authError}</div>}
          <form onSubmit={submitAuth} className="space-y-3">
            {isRegister && (
              <>
                <input className="field" required placeholder="Full name" value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} />
                <input className="field" required type="tel" placeholder="Phone number" value={authForm.phone} onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })} />
                <input className="field" required type="password" autoComplete="off" placeholder="Staff registration code" value={authForm.staffRegistrationCode} onChange={(e) => setAuthForm({ ...authForm, staffRegistrationCode: e.target.value })} />
                <p className="text-xs text-[#85877f]">Enter the `STAFF_REGISTRATION_CODE` from the backend `.env` file. Restart the backend after changing it.</p>
              </>
            )}
            <input className="field" required type="email" placeholder="Email address" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} />
            <input className="field" required minLength="8" type="password" placeholder="Password (at least 8 characters)" value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} />
            <button type="submit" className="primary-button w-full">{isRegister ? 'Create account' : 'Sign in'}</button>
          </form>
          <button type="button" onClick={() => setIsRegister(!isRegister)} className="mt-4 text-xs font-bold text-[#77796f] hover:text-[#963030]">{isRegister ? 'Already registered? Sign in' : 'Need staff access? Create account'}</button>
        </section>

        <section className="panel p-6">
          <div className="mb-5 border-b border-[#ecece6] pb-4"><h2 className="font-serif text-xl font-bold">Track a booking</h2><p className="mt-1 text-xs text-[#85877f]">Search by phone number or booking reference.</p></div>
          <form onSubmit={lookupBooking} className="flex gap-2">
            <input className="field" required placeholder="Phone or booking ID" value={lookupQuery} onChange={(e) => setLookupQuery(e.target.value)} />
            <button type="submit" className="primary-button !px-4"><Search className="w-4 h-4" />Track</button>
          </form>
          {lookupError && <p className="mt-4 text-xs text-[#963030]">{lookupError}</p>}
          <div className="mt-5 space-y-2">
            {bookings.map((booking) => (
              <article key={booking.id} className="flex items-center justify-between gap-3 border-t border-[#ecece6] py-3">
                <div><p className="text-sm font-bold text-[#343633]">{booking.patientName} · <span className="text-[#b93535]">{formatBloodGroup(booking.bloodGroup)} / {booking.unitsRequired}u</span></p><p className="mt-1 text-xs text-[#85877f]">{booking.hospitalName} · needed {formatDate(booking.requiredDate)}</p><p className="mt-1 text-[10px] font-mono text-[#aaa]" >Ref: {booking.bookingCode}</p></div>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${booking.status === 'APPROVED' ? 'bg-[#edf5f0] text-[#47745d]' : booking.status === 'REJECTED' ? 'bg-[#f8ecec] text-[#963030]' : 'bg-[#f6f0dd] text-[#806a3f]'}`}>{booking.status}</span>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
