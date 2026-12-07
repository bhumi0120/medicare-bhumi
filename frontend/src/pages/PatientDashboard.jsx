import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/useAuth';

function formatAvailableDays(timings) {
  try {
    const parsedTimings = typeof timings === 'string' ? JSON.parse(timings) : timings;
    return Array.isArray(parsedTimings?.days) ? parsedTimings.days.join(', ') : 'Schedule unavailable';
  } catch {
    return 'Schedule unavailable';
  }
}

export default function PatientDashboard() {
  const { user, logoutUser } = useAuth();
  const [tab, setTab] = useState('doctors');
  const [doctors, setDoctors] = useState([]);
  const [spec, setSpec] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [labTests, setLabTests] = useState([]);
  const [labBookings, setLabBookings] = useState([]);
  const [bookingDoc, setBookingDoc] = useState(null);
  const [apptForm, setApptForm] = useState({ appointment_date: '', slot_time: '', reason: '' });
  const [availableSlots, setAvailableSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotError, setSlotError] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const slotRequestId = useRef(0);
  const [msg, setMsg] = useState('');
  const [msgError, setMsgError] = useState(false);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadAll = useCallback(async () => {
    const results = await Promise.allSettled([
      api.get(`/doctors${spec ? `?specialization=${encodeURIComponent(spec)}` : ''}`),
      api.get('/appointments'),
      api.get('/prescriptions'),
      api.get('/labs/tests'),
      api.get('/labs/bookings'),
    ]);

    const errors = [];
    const [doctorsResult, appointmentsResult, prescriptionsResult, labTestsResult, labBookingsResult] = results;
    if (doctorsResult.status === 'fulfilled') {
      setDoctors(doctorsResult.value.data.doctors);
    } else {
      errors.push(`Doctors: ${doctorsResult.reason.response?.data?.message || doctorsResult.reason.message}`);
    }
    if (appointmentsResult.status === 'fulfilled') setAppointments(appointmentsResult.value.data);
    else errors.push(`Appointments: ${appointmentsResult.reason.response?.data?.message || appointmentsResult.reason.message}`);
    if (prescriptionsResult.status === 'fulfilled') setPrescriptions(prescriptionsResult.value.data);
    else errors.push(`Prescriptions: ${prescriptionsResult.reason.response?.data?.message || prescriptionsResult.reason.message}`);
    if (labTestsResult.status === 'fulfilled') setLabTests(labTestsResult.value.data);
    else errors.push(`Lab tests: ${labTestsResult.reason.response?.data?.message || labTestsResult.reason.message}`);
    if (labBookingsResult.status === 'fulfilled') setLabBookings(labBookingsResult.value.data);
    else errors.push(`Lab bookings: ${labBookingsResult.reason.response?.data?.message || labBookingsResult.reason.message}`);

    setLoadError(errors.join(' '));
    setDoctorsLoading(false);
  }, [spec]);

  useEffect(() => {
    Promise.resolve().then(loadAll);
  }, [loadAll]);

  const handleAppointmentDateChange = async (e) => {
    const appointment_date = e.target.value;
    const requestId = ++slotRequestId.current;
    setApptForm((current) => ({ ...current, appointment_date, slot_time: '' }));
    setAvailableSlots([]);
    setSlotError('');
    setBookingError('');
    if (!appointment_date) {
      setSlotsLoading(false);
      return;
    }

    setSlotsLoading(true);
    try {
      const { data } = await api.get(`/doctors/${bookingDoc.id}/slots`, { params: { date: appointment_date } });
      if (requestId !== slotRequestId.current) return;
      const slots = data.slots.filter((slot) => !slot.isBooked);
      setAvailableSlots(slots);
      if (!data.isWorkingDay) setSlotError('This doctor is not available on the selected date.');
      else if (slots.length === 0) setSlotError('There are no available slots on the selected date.');
    } catch (err) {
      if (requestId === slotRequestId.current) {
        setSlotError(err.response?.data?.message || 'Could not load available slots.');
      }
    } finally {
      if (requestId === slotRequestId.current) setSlotsLoading(false);
    }
  };

  const closeBooking = () => {
    slotRequestId.current += 1;
    setBookingDoc(null);
    setAvailableSlots([]);
    setSlotsLoading(false);
    setSlotError('');
    setBookingError('');
  };

  const bookAppointment = async (e) => {
    e.preventDefault();
    setBookingSubmitting(true);
    setBookingError('');
    try {
      await api.post('/appointments', {
        doctor_id: bookingDoc.id,
        appointment_date: apptForm.appointment_date,
        slot_time: apptForm.slot_time,
        reason: apptForm.reason,
      });
      setMsg('Appointment booked successfully!');
      setMsgError(false);
      closeBooking();
      setApptForm({ appointment_date: '', slot_time: '', reason: '' });
      await loadAll();
    } catch (err) {
      setBookingError(err.response?.data?.message || 'Booking failed. Please try again.');
    } finally {
      setBookingSubmitting(false);
    }
  };

  const bookLabTest = async (testId) => {
    const date = prompt('Enter preferred test date (YYYY-MM-DD):', new Date().toISOString().slice(0, 10));
    if (!date) return;
    try {
      await api.post('/labs/bookings', { lab_test_id: testId, booking_date: date });
      setMsg('Lab test booked!');
      setMsgError(false);
      await loadAll();
    } catch (err) {
      setMsg(err.response?.data?.message || 'Could not book lab test.');
      setMsgError(true);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-teal-800 text-white px-6 py-4 flex justify-between items-center no-print">
        <div>
          <h1 className="text-xl font-bold">+ MediCare — Patient Portal</h1>
          <p className="text-xs text-teal-200">Welcome, {user?.name}</p>
        </div>
        <button onClick={logoutUser} className="px-4 py-1.5 bg-teal-700 hover:bg-teal-600 rounded-lg text-sm">Logout</button>
      </header>

      <div className="max-w-6xl mx-auto p-6">
        {msg && (
          <div className={`mb-4 p-3 rounded-lg text-sm border ${msgError ? 'bg-red-50 border-red-200 text-red-700' : 'bg-teal-50 border-teal-200 text-teal-800'}`}>
            {msg}
          </div>
        )}
        {loadError && <p role="alert" className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{loadError}</p>}

        <div className="flex flex-wrap gap-2 mb-6 no-print">
          {[
            ['doctors', 'Find Doctors'],
            ['appointments', `My Appointments (${appointments.length})`],
            ['prescriptions', `My Prescriptions (${prescriptions.length})`],
            ['labs', 'Lab Tests & Reports'],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => { setTab(key); setMsg(''); setMsgError(false); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === key ? 'bg-teal-700 text-white' : 'bg-white border text-slate-700'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'doctors' && (
          <div>
            <div className="mb-4 flex gap-3">
              <select value={spec} onChange={(e) => setSpec(e.target.value)} className="px-3 py-2 border rounded-lg bg-white text-sm">
                <option value="">All Specializations</option>
                <option value="Cardiology">Cardiology</option>
                <option value="Dermatology">Dermatology</option>
                <option value="General Physician">General Physician</option>
                <option value="Neurology">Neurology</option>
                <option value="Orthopedics">Orthopedics</option>
                <option value="Pediatrics">Pediatrics</option>
              </select>
            </div>
            {doctorsLoading ? (
              <p className="text-sm text-slate-500">Loading doctors...</p>
            ) : doctors.length === 0 ? (
              <p className="text-sm text-slate-500">No doctors found. Please try another specialization.</p>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {doctors.map((doc) => (
                  <div key={doc.id} className="bg-white p-5 rounded-xl border shadow-sm flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-slate-900">{doc.name}</h3>
                      <p className="text-sm text-teal-700 font-medium">{doc.specialization}</p>
                      <p className="text-xs text-slate-500 mt-1">{doc.experience_years} yrs exp • Fee: ₹{doc.consultation_fee}</p>
                      <p className="text-xs text-slate-500">Available: {formatAvailableDays(doc.timings)}</p>
                    </div>
                    <button onClick={() => {
                      setBookingDoc(doc);
                      setApptForm({ appointment_date: '', slot_time: '', reason: '' });
                      setAvailableSlots([]);
                      setSlotError('');
                      setBookingError('');
                    }} className="px-4 py-2 bg-teal-700 text-white text-sm rounded-lg hover:bg-teal-800">
                      Book Slot
                    </button>
                  </div>
                ))}
              </div>
            )}

            {bookingDoc && (
              <form onSubmit={bookAppointment} className="mt-6 bg-white p-6 rounded-xl border max-w-lg shadow">
                <h3 className="font-bold text-lg mb-3">Book Appointment with {bookingDoc.name}</h3>
                <div className="space-y-3">
                  <input required type="date" min={new Date().toISOString().slice(0, 10)} value={apptForm.appointment_date} onChange={handleAppointmentDateChange} className="w-full px-3 py-2 border rounded-lg" />
                  <select required disabled={slotsLoading || availableSlots.length === 0} value={apptForm.slot_time} onChange={(e) => setApptForm({ ...apptForm, slot_time: e.target.value })} className="w-full px-3 py-2 border rounded-lg disabled:bg-slate-100">
                    <option value="">{slotsLoading ? 'Loading available times...' : 'Select an available time'}</option>
                    {availableSlots.map(({ time }) => <option key={time} value={time}>{time}</option>)}
                  </select>
                  {slotError && <p role="alert" className="text-sm text-red-700">{slotError}</p>}
                  <input type="text" placeholder="Reason for visit (optional)" value={apptForm.reason} onChange={(e) => setApptForm({ ...apptForm, reason: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
                  {bookingError && <p role="alert" className="text-sm text-red-700">{bookingError}</p>}
                  <div className="flex gap-2">
                    <button type="submit" disabled={bookingSubmitting} className="px-4 py-2 bg-teal-700 text-white rounded-lg text-sm disabled:opacity-60">{bookingSubmitting ? 'Booking...' : 'Confirm Booking'}</button>
                    <button type="button" onClick={closeBooking} className="px-4 py-2 bg-slate-200 rounded-lg text-sm">Cancel</button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}

        {tab === 'appointments' && (
          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="p-3">Doctor</th>
                  <th className="p-3">Date & Slot</th>
                  <th className="p-3">Reason</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((a) => (
                  <tr key={a.id} className="border-t">
                    <td className="p-3 font-medium">{a.doctor_name} ({a.specialization})</td>
                    <td className="p-3">{a.appointment_date?.slice(0, 10)} • {a.slot_time}</td>
                    <td className="p-3">{a.reason || '-'}</td>
                    <td className="p-3"><span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-teal-100 text-teal-800">{a.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'prescriptions' && (
          <div className="space-y-4">
            {prescriptions.map((rx) => (
              <div key={rx.id} className="bg-white p-5 rounded-xl border shadow-sm">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-slate-900">Prescription #{rx.id} — {rx.doctor_name}</h3>
                    <p className="text-sm text-slate-600 mt-1"><strong>Notes:</strong> {rx.notes || 'None'}</p>
                  </div>
                  <button onClick={() => window.print()} className="px-3 py-1.5 bg-slate-800 text-white text-xs rounded-lg no-print">Print Rx</button>
                </div>
                <table className="w-full text-xs mt-4 border">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="p-2 text-left">Medicine</th>
                      <th className="p-2 text-left">Dose & Frequency</th>
                      <th className="p-2 text-left">Duration</th>
                      <th className="p-2 text-left">Qty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rx.items?.map((item, idx) => (
                      <tr key={idx} className="border-t">
                        <td className="p-2 font-medium">{item.medicine_name}</td>
                        <td className="p-2">{item.dose} • {item.frequency}</td>
                        <td className="p-2">{item.duration}</td>
                        <td className="p-2">{item.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}

        {tab === 'labs' && (
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-bold mb-3">Available Lab Tests</h3>
              <div className="space-y-3">
                {labTests.map((t) => (
                  <div key={t.id} className="bg-white p-4 rounded-xl border flex justify-between items-center">
                    <div>
                      <p className="font-semibold">{t.name}</p>
                      <p className="text-xs text-slate-500">{t.description} • ₹{t.price}</p>
                    </div>
                    <button onClick={() => bookLabTest(t.id)} className="px-3 py-1.5 bg-teal-700 text-white text-xs rounded-lg">Book</button>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="font-bold mb-3">My Lab Bookings & Results</h3>
              <div className="space-y-3">
                {labBookings.map((b) => (
                  <div key={b.id} className="bg-white p-4 rounded-xl border">
                    <p className="font-semibold">{b.test_name}</p>
                    <p className="text-xs text-slate-500">Date: {b.booking_date?.slice(0, 10)} • Status: <strong>{b.status}</strong></p>
                    {b.report_url && <p className="mt-2 text-xs text-teal-700">Report: {b.report_url}</p>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}