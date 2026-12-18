import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Droplet,
  HeartHandshake,
  MapPin,
  PhoneCall,
  PlusCircle,
  Siren,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { BLOOD_GROUPS, formatBloodGroup } from '../utils/formatters';

const INITIAL_BOOKING = {
  patientName: '',
  patientPhone: '',
  hospitalName: '',
  bloodGroup: 'O_POS',
  unitsRequired: 1,
  requiredDate: '',
};

const INITIAL_EMERGENCY = {
  patientName: '',
  contactPhone: '',
  bloodGroup: 'O_NEG',
  unitsNeeded: 1,
  location: '',
  urgency: 'CRITICAL',
};

export default function BloodBankPortal() {
  const { user } = useAuth();
  const [summary, setSummary] = useState([]);
  const [compatibilityMap, setCompatibilityMap] = useState({});
  const [emergencies, setEmergencies] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState('');
  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const statusTimeout = useRef(null);
  const [lastBookingCode, setLastBookingCode] = useState('');
  const [showEmergencyForm, setShowEmergencyForm] = useState(false);
  const [activePledgeId, setActivePledgeId] = useState(null);
  const [pledgeForm, setPledgeForm] = useState({ donorName: '', donorPhone: '', bloodGroup: 'O_POS', notes: '' });
  const [booking, setBooking] = useState(INITIAL_BOOKING);
  const [emergencyForm, setEmergencyForm] = useState(INITIAL_EMERGENCY);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [summaryRes, emergencyRes] = await Promise.all([
        axiosClient.get('/deposits/summary'),
        axiosClient.get('/emergencies'),
      ]);
      setSummary(summaryRes.data.summary || []);
      setCompatibilityMap(summaryRes.data.compatibilityMap || {});
      setEmergencies(emergencyRes.data || []);
      setDataError('');
    } catch (err) {
      setDataError(err.response?.data?.error || 'Live inventory could not be loaded. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const notify = (message, code = '') => {
    setStatusMsg(message);
    setLastBookingCode(code);
    window.clearTimeout(statusTimeout.current);
    statusTimeout.current = window.setTimeout(() => {
      setStatusMsg('');
      setLastBookingCode('');
    }, 6000);
  };

  useEffect(() => () => window.clearTimeout(statusTimeout.current), []);

  const submitBooking = async (event) => {
    event.preventDefault();
    try {
      const res = await axiosClient.post('/bookings', booking);
      notify('Blood booking submitted. Keep this tracking code.', res.data.bookingCode);
      setBooking(INITIAL_BOOKING);
    } catch (err) {
      notify(err.response?.data?.error || 'Failed to submit booking');
    }
  };

  const submitEmergency = async (event) => {
    event.preventDefault();
    try {
      await axiosClient.post('/emergencies', emergencyForm);
      notify('Emergency requirement published.');
      setEmergencyForm(INITIAL_EMERGENCY);
      setShowEmergencyForm(false);
      fetchData();
    } catch (err) {
      notify(err.response?.data?.error || 'Failed to publish emergency');
    }
  };

  const submitPledge = async (event, emergencyId) => {
    event.preventDefault();
    try {
      await axiosClient.post(`/emergencies/${emergencyId}/respond`, pledgeForm);
      notify('Thank you. Your donor pledge was recorded.');
      setActivePledgeId(null);
      setPledgeForm({ donorName: '', donorPhone: '', bloodGroup: 'O_POS', notes: '' });
      fetchData();
    } catch (err) {
      notify(err.response?.data?.error || 'Failed to record donor pledge');
    }
  };

  const closeEmergency = async (id) => {
    try {
      await axiosClient.patch(`/emergencies/${id}/close`);
      notify('Emergency requirement marked fulfilled.');
      fetchData();
    } catch {
      notify('Could not update emergency status.');
    }
  };

  const groupTotals = BLOOD_GROUPS.map((bloodGroup) => {
    const matches = summary.filter((item) => item.bloodGroup === bloodGroup);
    const totalUnits = matches.reduce((sum, item) => sum + (item._sum?.units || 0), 0);
    const areas = matches.map((item) => `${item.storageArea} · ${item._sum?.units || 0}`);
    return { bloodGroup, totalUnits, areas };
  });
  const visibleGroups = selectedGroup ? groupTotals.filter((item) => item.bloodGroup === selectedGroup) : groupTotals;
  const totalUnits = groupTotals.reduce((sum, group) => sum + group.totalUnits, 0);
  const stockTypes = groupTotals.filter((group) => group.totalUnits > 0).length;
  const compatibleTypes = selectedGroup ? compatibilityMap[selectedGroup] || [] : [];

  return (
    <div>
      <div className="page-heading">
        <div>
          <h1>Blood network</h1>
          <p>Current inventory, emergency requests and patient reservations.</p>
        </div>
        <button type="button" onClick={() => setShowEmergencyForm(!showEmergencyForm)} className={showEmergencyForm ? 'secondary-button' : 'danger-button'}>
          {showEmergencyForm ? <Check className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
          {showEmergencyForm ? 'Close request' : 'Post urgent request'}
        </button>
      </div>

      {dataError && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#eccdcd] bg-[#fff7f7] px-4 py-3 text-sm text-[#963030]">
          <span>{dataError}</span>
          <button type="button" onClick={fetchData} className="secondary-button !min-h-8">Retry</button>
        </div>
      )}

      {statusMsg && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d6dfd8] bg-[#f4faf6] px-4 py-3 text-sm text-[#3f6853]">
          <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4" />{statusMsg}</span>
          {lastBookingCode && <code className="rounded-md border border-[#bfd2c5] bg-white px-2.5 py-1 text-xs font-bold">{lastBookingCode}</code>}
        </div>
      )}

      <div className="mb-5 grid grid-cols-1 sm:grid-cols-3 border-y border-[#dedfd8]">
        {[
          { label: 'Available units', value: totalUnits, icon: Droplet },
          { label: 'Blood groups in stock', value: `${stockTypes} / 8`, icon: Building2 },
          { label: 'Active requests', value: emergencies.length, icon: Siren },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="flex items-center justify-between border-b border-[#dedfd8] px-5 py-4 sm:border-b-0 sm:border-r last:border-r-0">
              <div><p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#898b82]">{stat.label}</p><p className="mt-1 font-serif text-3xl font-bold text-[#30312f]">{stat.value}</p></div>
              <Icon className="w-5 h-5 text-[#b93535]" />
            </div>
          );
        })}
      </div>

      {showEmergencyForm && (
        <form onSubmit={submitEmergency} className="panel mb-5 p-5">
          <div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#963030]"><AlertTriangle className="w-4 h-4" />Broadcast emergency requirement</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <input className="field" required placeholder="Patient name" value={emergencyForm.patientName} onChange={(e) => setEmergencyForm({ ...emergencyForm, patientName: e.target.value })} />
            <input className="field" required type="tel" placeholder="Contact phone" value={emergencyForm.contactPhone} onChange={(e) => setEmergencyForm({ ...emergencyForm, contactPhone: e.target.value })} />
            <select className="field" value={emergencyForm.bloodGroup} onChange={(e) => setEmergencyForm({ ...emergencyForm, bloodGroup: e.target.value })}>
              {BLOOD_GROUPS.map((group) => <option key={group} value={group}>{formatBloodGroup(group)}</option>)}
            </select>
            <input className="field" required type="text" placeholder="Hospital or location" value={emergencyForm.location} onChange={(e) => setEmergencyForm({ ...emergencyForm, location: e.target.value })} />
            <input className="field" required type="number" min="1" placeholder="Units needed" value={emergencyForm.unitsNeeded} onChange={(e) => setEmergencyForm({ ...emergencyForm, unitsNeeded: e.target.value })} />
            <button type="submit" className="primary-button">Publish alert</button>
          </div>
        </form>
      )}

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setSelectedGroup('')} className={`rounded-full px-3 py-2 text-xs font-bold ${selectedGroup === '' ? 'bg-[#30312f] text-white' : 'border border-[#d8d9d1] bg-white text-[#686a62]'}`}>All</button>
        {BLOOD_GROUPS.map((group) => (
          <button type="button" key={group} onClick={() => setSelectedGroup(selectedGroup === group ? '' : group)} className={`rounded-full px-3 py-2 text-xs font-bold ${selectedGroup === group ? 'bg-[#b93535] text-white' : 'border border-[#d8d9d1] bg-white text-[#686a62]'}`}>{formatBloodGroup(group)}</button>
        ))}
      </div>

      {selectedGroup && compatibleTypes.length > 0 && (
        <div className="mb-5 border-l-2 border-[#b93535] bg-[#fff] px-4 py-3 text-xs text-[#65675f]">
          Compatible donor groups for <strong className="text-[#963030]">{formatBloodGroup(selectedGroup)}</strong>:
          {' '}{compatibleTypes.map(formatBloodGroup).join('  ·  ')}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-5">
        <div className="min-w-0">
          <div className="mb-5">
            <div className="mb-3 flex items-center justify-between"><h2 className="section-title">Central availability</h2><span className="text-[11px] text-[#96978f]">Select a group to reserve</span></div>
            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">{[...Array(8)].map((_, index) => <div key={index} className="h-28 animate-pulse rounded-xl border border-[#dedfd8] bg-white" />)}</div>
            ) : dataError ? (
              <div className="panel px-5 py-10 text-center text-sm text-[#85877f]">Stock information is unavailable until the service reconnects.</div>
            ) : totalUnits === 0 ? (
              <div className="panel px-5 py-10 text-center">
                <Droplet className="mx-auto mb-3 h-6 w-6 text-[#b93535]" />
                <p className="text-sm font-bold text-[#454741]">No blood units are currently available</p>
                <p className="mt-1 text-xs text-[#85877f]">Available, unexpired stock will appear here once it is recorded.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {visibleGroups.map((item) => {
                  const inStock = item.totalUnits > 0;
                  const selected = booking.bloodGroup === item.bloodGroup;
                  return (
                    <button type="button" key={item.bloodGroup} onClick={() => setBooking({ ...booking, bloodGroup: item.bloodGroup })} className={`panel min-h-32 p-4 text-left ${selected ? '!border-[#b93535] ring-2 ring-[#b93535]/10' : ''} ${inStock ? '' : 'opacity-55'}`}>
                      <div className="flex items-center justify-between"><span className="font-serif text-3xl font-bold text-[#b93535]">{formatBloodGroup(item.bloodGroup)}</span><span className={`h-2 w-2 rounded-full ${inStock ? 'bg-[#5a9675]' : 'bg-[#aaa]'}`} /></div>
                      <p className="mt-4 text-2xl font-bold text-[#30312f]">{item.totalUnits} <span className="text-xs font-normal text-[#8a8c83]">units</span></p>
                      <p className="mt-2 truncate text-[10px] text-[#9a9b94]">{item.areas.join('  ·  ') || 'No active bags'}</p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between"><h2 className="section-title">Urgent requirements</h2><span className="text-xs text-[#96978f]">{emergencies.length} active</span></div>
            {emergencies.length === 0 ? (
              <div className="panel py-10 text-center text-sm text-[#85877f]">No emergency requirements are active.</div>
            ) : (
              <div className="space-y-3">
                {emergencies.map((emergency) => {
                  const isPledging = activePledgeId === emergency.id;
                  return (
                    <article key={emergency.id} className="panel border-l-4 border-l-[#b93535] p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="mb-2 flex flex-wrap gap-2 text-[10px] font-bold uppercase"><span className="rounded-md bg-[#f5e8e8] px-2 py-1 text-[#963030]">{formatBloodGroup(emergency.bloodGroup)} · {emergency.unitsNeeded} units</span><span className="rounded-md bg-[#f6f0dd] px-2 py-1 text-[#806a3f]">{emergency.urgency}</span></div>
                          <h3 className="text-sm font-bold text-[#343633]">{emergency.patientName}</h3>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-[#85877f]"><MapPin className="w-3.5 h-3.5" />{emergency.location}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button type="button" onClick={() => { setActivePledgeId(isPledging ? null : emergency.id); setPledgeForm({ ...pledgeForm, bloodGroup: emergency.bloodGroup }); }} className="secondary-button !min-h-9"><HeartHandshake className="w-4 h-4 text-[#b93535]" />Pledge</button>
                          <a href={`tel:${emergency.contactPhone}`} className="primary-button !min-h-9"><PhoneCall className="w-4 h-4" />Call</a>
                          {(user?.role === 'ADMIN' || user?.role === 'STAFF') && (
                            <button type="button" onClick={() => closeEmergency(emergency.id)} className="secondary-button !min-h-9"><Check className="w-4 h-4 text-[#2f7356]" />Fulfilled</button>
                          )}
                        </div>
                      </div>
                      {isPledging && (
                        <form onSubmit={(event) => submitPledge(event, emergency.id)} className="mt-4 grid grid-cols-1 sm:grid-cols-4 gap-2 border-t border-[#ecece6] pt-4">
                          <input className="field" required placeholder="Your name" value={pledgeForm.donorName} onChange={(e) => setPledgeForm({ ...pledgeForm, donorName: e.target.value })} />
                          <input className="field" required type="tel" placeholder="Your phone" value={pledgeForm.donorPhone} onChange={(e) => setPledgeForm({ ...pledgeForm, donorPhone: e.target.value })} />
                          <select className="field" value={pledgeForm.bloodGroup} onChange={(e) => setPledgeForm({ ...pledgeForm, bloodGroup: e.target.value })}>{BLOOD_GROUPS.map((group) => <option key={group} value={group}>{formatBloodGroup(group)}</option>)}</select>
                          <button type="submit" className="primary-button">Confirm pledge</button>
                        </form>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <aside className="panel h-fit p-5">
          <div className="mb-5 border-b border-[#ecece6] pb-4"><h2 className="font-serif text-xl font-bold text-[#30312f]">Reserve blood</h2><p className="mt-1 text-xs text-[#85877f]">Submit a patient booking for review.</p></div>
          <form onSubmit={submitBooking} className="space-y-3">
            <div><label className="mb-1 block text-[11px] font-bold text-[#77796f]">Patient name</label><input className="field" required value={booking.patientName} onChange={(e) => setBooking({ ...booking, patientName: e.target.value })} /></div>
            <div><label className="mb-1 block text-[11px] font-bold text-[#77796f]">Contact number</label><input className="field" required type="tel" value={booking.patientPhone} onChange={(e) => setBooking({ ...booking, patientPhone: e.target.value })} /></div>
            <div><label className="mb-1 block text-[11px] font-bold text-[#77796f]">Hospital</label><div className="relative"><Building2 className="absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-[#aaa]" /><input className="field pl-9" required value={booking.hospitalName} onChange={(e) => setBooking({ ...booking, hospitalName: e.target.value })} /></div></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="mb-1 block text-[11px] font-bold text-[#77796f]">Blood group</label><select className="field" value={booking.bloodGroup} onChange={(e) => setBooking({ ...booking, bloodGroup: e.target.value })}>{BLOOD_GROUPS.map((group) => <option key={group} value={group}>{formatBloodGroup(group)}</option>)}</select></div>
              <div><label className="mb-1 block text-[11px] font-bold text-[#77796f]">Units</label><input className="field" required type="number" min="1" max="10" value={booking.unitsRequired} onChange={(e) => setBooking({ ...booking, unitsRequired: e.target.value })} /></div>
            </div>
            <div><label className="mb-1 block text-[11px] font-bold text-[#77796f]">Required date</label><div className="relative"><Calendar className="absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-[#aaa]" /><input className="field pl-9" required type="date" value={booking.requiredDate} onChange={(e) => setBooking({ ...booking, requiredDate: e.target.value })} /></div></div>
            <button type="submit" className="primary-button w-full">Submit booking</button>
          </form>
        </aside>
      </div>
    </div>
  );
}
