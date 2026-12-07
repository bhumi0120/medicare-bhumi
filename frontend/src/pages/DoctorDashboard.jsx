import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/useAuth';

export default function DoctorDashboard() {
  const { user, logoutUser } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([{ medicine_id: '', dose: '1 tablet', frequency: 'Twice daily after food', duration: '5 days', quantity: 10 }]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [appointmentsResponse, medicinesResponse] = await Promise.all([
        api.get('/appointments'),
        api.get('/pharmacy/medicines'),
      ]);
      setAppointments(appointmentsResponse.data);
      setMedicines(medicinesResponse.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load doctor dashboard.');
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(loadData);
  }, [loadData]);

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/appointments/${id}/status`, { status });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update appointment.');
    }
  };

  const addMedicineRow = () => {
    setItems([...items, { medicine_id: '', dose: '1 tablet', frequency: 'Once daily', duration: '5 days', quantity: 5 }]);
  };

  const submitPrescription = async (e) => {
    e.preventDefault();
    try {
      const prescriptionNotes = [`Diagnosis: ${diagnosis.trim()}`, notes.trim()].filter(Boolean).join('\n');
      await api.post('/prescriptions', {
        appointment_id: selectedAppt.id,
        notes: prescriptionNotes,
        items: items.map((item) => ({
          medicine_id: Number(item.medicine_id),
          dose: item.dose,
          frequency: item.frequency,
          duration: item.duration,
          quantity: Number(item.quantity),
        })),
      });
      setMsg('Prescription issued & appointment marked COMPLETED!');
      setError('');
      setSelectedAppt(null);
      setDiagnosis('');
      setNotes('');
      setItems([{ medicine_id: '', dose: '1 tablet', frequency: 'Twice daily after food', duration: '5 days', quantity: 10 }]);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Error issuing prescription.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-teal-900 text-white px-6 py-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold">+ MediCare — Doctor Portal</h1>
          <p className="text-xs text-teal-200">{user?.name}</p>
        </div>
        <button onClick={logoutUser} className="px-4 py-1.5 bg-teal-700 rounded-lg text-sm">Logout</button>
      </header>

      <div className="max-w-6xl mx-auto p-6">
        {error && <p role="alert" className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</p>}
        {msg && <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-sm">{msg}</div>}

        <h2 className="font-bold text-lg mb-3">Patient Appointments</h2>
        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-100">
              <tr>
                <th className="p-3">Patient</th>
                <th className="p-3">Date & Slot</th>
                <th className="p-3">Reason</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((a) => (
                <tr key={a.id} className="border-t">
                  <td className="p-3 font-medium">{a.patient_name}</td>
                  <td className="p-3">{a.appointment_date?.slice(0, 10)} • {a.slot_time}</td>
                  <td className="p-3">{a.reason || '-'}</td>
                  <td className="p-3 font-semibold">{a.status}</td>
                  <td className="p-3 flex gap-2">
                    {a.status === 'CONFIRMED' && (
                      <>
                        <button onClick={() => updateStatus(a.id, 'NO_SHOW')} className="px-2.5 py-1 bg-amber-600 text-white rounded text-xs">No-show</button>
                        <button onClick={() => updateStatus(a.id, 'CANCELLED')} className="px-2.5 py-1 bg-red-600 text-white rounded text-xs">Cancel</button>
                      </>
                    )}
                    {a.status === 'CONFIRMED' && (
                      <button onClick={() => setSelectedAppt(a)} className="px-2.5 py-1 bg-teal-700 text-white rounded text-xs">Write Prescription</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selectedAppt && (
          <form onSubmit={submitPrescription} className="mt-6 bg-white p-6 rounded-xl border shadow">
            <h3 className="font-bold text-lg mb-4">Write E-Prescription for {selectedAppt.patient_name}</h3>
            <div className="grid md:grid-cols-2 gap-4 mb-4">
              <input required placeholder="Diagnosis (e.g., Viral Fever)" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} className="px-3 py-2 border rounded-lg" />
              <input placeholder="Additional Notes" value={notes} onChange={(e) => setNotes(e.target.value)} className="px-3 py-2 border rounded-lg" />
            </div>

            <h4 className="font-semibold text-sm mb-2">Medicines</h4>
            {items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-5 gap-2 mb-2">
                <select required value={item.medicine_id} onChange={(e) => {
                  const copy = [...items]; copy[idx].medicine_id = e.target.value; setItems(copy);
                }} className="px-2 py-2 border rounded-lg text-sm">
                  <option value="">Select Medicine</option>
                  {medicines.map((m) => <option key={m.id} value={m.id}>{m.name} (Stock: {m.stock})</option>)}
                </select>
                <input required placeholder="Dose" value={item.dose} onChange={(e) => {
                  const copy = [...items]; copy[idx].dose = e.target.value; setItems(copy);
                }} className="px-2 py-2 border rounded-lg text-sm" />
                <input required placeholder="Frequency" value={item.frequency} onChange={(e) => {
                  const copy = [...items]; copy[idx].frequency = e.target.value; setItems(copy);
                }} className="px-2 py-2 border rounded-lg text-sm" />
                <input required placeholder="Duration" value={item.duration} onChange={(e) => {
                  const copy = [...items]; copy[idx].duration = e.target.value; setItems(copy);
                }} className="px-2 py-2 border rounded-lg text-sm" />
                <input required type="number" min="1" value={item.quantity} onChange={(e) => {
                  const copy = [...items]; copy[idx].quantity = e.target.value; setItems(copy);
                }} className="px-2 py-2 border rounded-lg text-sm" />
              </div>
            ))}

            <div className="mt-4 flex gap-3">
              <button type="button" onClick={addMedicineRow} className="px-3 py-2 bg-slate-200 rounded-lg text-xs font-medium">+ Add Medicine</button>
              <button type="submit" className="px-4 py-2 bg-teal-700 text-white rounded-lg text-sm font-semibold">Issue Prescription</button>
              <button type="button" onClick={() => setSelectedAppt(null)} className="px-3 py-2 bg-slate-100 rounded-lg text-sm">Cancel</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}