import { useState } from 'react';
import { ArrowRight, Building2, HeartPulse, Lock, Search, ShieldCheck, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axiosClient from '../api/axiosClient';
import { formatBloodGroup, formatDate } from '../utils/formatters';

const LOGIN_OPTIONS = [
  { role: 'DONOR', label: 'Donor', detail: 'Your profile & history', icon: UserRound },
  { role: 'STAFF', label: 'Staff', detail: 'Daily blood-bank work', icon: Building2 },
  { role: 'ADMIN', label: 'Administrator', detail: 'System operations', icon: ShieldCheck },
];

export default function LoginAndTrackPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [accountType, setAccountType] = useState('DONOR');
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
      const account = isRegister
        ? await register(authForm)
        : await login(authForm.email, authForm.password, accountType);
      if (account.role === 'DONOR') {
        navigate('/donor');
      } else if (account.role === 'STAFF') {
        navigate('/inventory');
      } else if (account.role === 'ADMIN') {
        navigate('/admin');
      } else {
        setAuthError('This account does not have portal access.');
      }
    } catch (err) {
      setAuthError(err.response?.data?.error || err.message || 'Authentication failed.');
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
    <div className="login-page">
      <header className="login-heading">
        <span className="eyebrow"><span className="eyebrow-dot" /> Local blood-bank coordination</span>
        <h1>Find the right record.<br /><span>Take the next step.</span></h1>
        <p>Donors can manage their profile, staff can record stock and requests, and patients can check a booking.</p>
      </header>

      <div className="login-layout">
        <section className="login-card">
          <div className="login-card-heading">
            <div className="login-lock"><Lock className="h-4 w-4" /></div>
            <div>
              <h2>{isRegister ? 'Create a staff account' : 'Sign in to JeevanSetu'}</h2>
              <p>{isRegister ? 'Staff accounts require an invitation code.' : 'Choose the account type assigned to you.'}</p>
            </div>
          </div>

          <div className="login-options" role="group" aria-label="Choose account type">
            {LOGIN_OPTIONS.map((option) => {
              const Icon = option.icon;
              const selected = accountType === option.role;
              return (
                <button
                  type="button"
                  key={option.role}
                  aria-pressed={selected}
                  onClick={() => { setAccountType(option.role); setIsRegister(false); setAuthError(''); }}
                  className={`login-option ${selected ? 'login-option-active' : ''}`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{option.label}</span>
                  <small>{option.detail}</small>
                </button>
              );
            })}
          </div>

          <div className="login-selected">
            <div className="login-selected-icon">
              {accountType === 'DONOR' ? <UserRound className="h-5 w-5" /> : accountType === 'STAFF' ? <Building2 className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
            </div>
            <div>
              <h3>{isRegister ? 'Join the care team' : `${LOGIN_OPTIONS.find((option) => option.role === accountType)?.label} sign in`}</h3>
              <p>{accountType === 'DONOR' ? 'Profile and donation history recorded by the blood bank.' : accountType === 'STAFF' ? 'Donor records, blood stock and the booking queue.' : 'System-wide operations, inventory and audit trail.'}</p>
            </div>
          </div>

          {authError && <div role="alert" className="login-error">{authError}</div>}

          <form onSubmit={submitAuth} className="login-form">
            {isRegister && accountType === 'STAFF' && (
              <>
                <label>Full name<input className="field" required autoComplete="name" placeholder="Your full name" value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} /></label>
                <label>Phone number<input className="field" required type="tel" autoComplete="tel" placeholder="Your contact number" value={authForm.phone} onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })} /></label>
                <label>Staff invitation code<input className="field" required type="password" autoComplete="off" placeholder="Enter your invitation code" value={authForm.staffRegistrationCode} onChange={(e) => setAuthForm({ ...authForm, staffRegistrationCode: e.target.value })} /></label>
                <p className="login-help">Staff registration is restricted to authorised invitees.</p>
              </>
            )}
            <label>Email address<input className="field" required type="email" autoComplete="email" placeholder="name@example.com" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} /></label>
            <label>Password<input className="field" required minLength="8" type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} placeholder="At least 8 characters" value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} /></label>
            <button type="submit" className="primary-button login-submit">
              {isRegister ? 'Create staff account' : `Continue as ${LOGIN_OPTIONS.find((option) => option.role === accountType)?.label}`}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {accountType === 'STAFF' ? (
            <button type="button" onClick={() => { setIsRegister(!isRegister); setAuthError(''); }} className="login-footer-link">{isRegister ? 'Already have a staff account? Sign in' : 'Authorised staff? Create an account'}</button>
          ) : accountType === 'DONOR' ? (
            <button type="button" onClick={() => navigate('/donors')} className="login-footer-link">New to donating? Register as a donor</button>
          ) : (
            <p className="login-help login-admin-note">Administrator accounts are provisioned securely by the system owner.</p>
          )}
        </section>

        <aside className="login-side">
          <section className="login-story">
            <div className="story-topline"><HeartPulse className="h-4 w-4" /> JeevanSetu · रक्तदान, जीवनदान</div>
            <h2>One place for<br />the next call.</h2>
            <p>Find a donor record, check what is in stock and see which patient requests need follow-up.</p>
            <div className="story-footer"><span>DONORS</span><i /><span>STOCK</span><i /><span>REQUESTS</span></div>
            <div className="story-accent story-accent-one" />
            <div className="story-accent story-accent-two" />
          </section>

          <section className="booking-card">
            <div className="booking-card-heading">
              <div className="booking-icon"><Search className="h-4 w-4" /></div>
              <div><h2>Check a booking</h2><p>Use the phone number or reference from your request.</p></div>
            </div>
            <form onSubmit={lookupBooking} className="booking-form">
              <input aria-label="Phone number or booking reference" className="field" required placeholder="Phone or booking ID" value={lookupQuery} onChange={(e) => setLookupQuery(e.target.value)} />
              <button type="submit" className="primary-button">Track</button>
            </form>
            {lookupError && <p role="alert" className="booking-error">{lookupError}</p>}
            <div className="booking-results">
              {bookings.map((booking) => (
                <article key={booking.id} className="booking-result">
                  <div>
                    <p className="booking-result-name">{booking.patientName} <span>{formatBloodGroup(booking.bloodGroup)} · {booking.unitsRequired} unit(s)</span></p>
                    <p className="booking-result-detail">{booking.hospitalName} · needed {formatDate(booking.requiredDate)}</p>
                    <p className="booking-reference">Ref: {booking.bookingCode}</p>
                  </div>
                  <span className={`booking-status booking-status-${booking.status.toLowerCase()}`}>{booking.status}</span>
                </article>
              ))}
            </div>
            <div className="booking-privacy"><ShieldCheck className="h-3.5 w-3.5" /> Booking details are checked securely.</div>
          </section>
        </aside>
      </div>
    </div>
  );
}
