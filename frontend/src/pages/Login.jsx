import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/useAuth';

export default function Login() {
  const [isRegister, setIsRegister] = useState(false);
  const [selectedRole, setSelectedRole] = useState('PATIENT');
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', age: '', gender: 'Female', blood_group: 'O+' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const { loginUser } = useAuth();
  const navigate = useNavigate();

  const demoAccounts = {
    PATIENT: { email: 'priya@medicare.in', password: 'patient123' },
    DOCTOR: { email: 'dr.rao@medicare.in', password: 'doctor123' },
    PHARMACIST: { email: 'pharma@medicare.in', password: 'pharma123' },
    ADMIN: { email: 'admin@medicare.in', password: 'admin123' },
  };

  const handleRolePick = (role) => {
    setSelectedRole(role);
    setIsRegister(false);
    setError('');
    setForm({ ...form, ...demoAccounts[role] });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      if (isRegister) {
        await api.post('/auth/register', form);
        setSuccess('Registration successful! Please sign in.');
        setIsRegister(false);
      } else {
        const res = await api.post('/auth/login', { email: form.email, password: form.password });
        loginUser(res.data.token, res.data.user);
        const roleRoute = {
          PATIENT: '/patient',
          DOCTOR: '/doctor',
          PHARMACIST: '/pharmacist',
          ADMIN: '/admin',
        };
        navigate(roleRoute[res.data.user.role] || '/');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Left Teal Panel */}
      <div className="md:w-5/12 bg-teal-800 text-white p-8 md:p-12 flex flex-col justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">+ MediCare</h1>
          <p className="mt-4 text-2xl font-semibold">Your health, organised.</p>
          <p className="mt-2 text-teal-100 text-sm">Appointments, prescriptions, lab tests & pharmacy in one unified platform.</p>

          <div className="mt-8 space-y-3">
            <p className="text-xs uppercase tracking-wider text-teal-200 font-semibold">Quick Role Select (Auto-fills Demo)</p>
            {['PATIENT', 'DOCTOR', 'PHARMACIST', 'ADMIN'].map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => handleRolePick(role)}
                className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl font-medium transition ${
                  selectedRole === role ? 'bg-white text-teal-900 shadow-md' : 'bg-teal-700/60 hover:bg-teal-700 text-white'
                }`}
              >
                <span>{role.charAt(0) + role.slice(1).toLowerCase()}</span>
                <span>→</span>
              </button>
            ))}
          </div>
        </div>
        <p className="text-xs text-teal-200 mt-8">Smart Hospital & Pharmacy Management System</p>
      </div>

      {/* Right Form Panel */}
      <div className="md:w-7/12 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-md">
          <h2 className="text-2xl font-bold text-slate-900">{isRegister ? 'Create Patient Account' : 'Welcome back'}</h2>
          <p className="text-sm text-slate-500 mt-1">
            {isRegister ? 'Register as a new patient to book appointments' : 'Sign in to continue to MediCare'}
          </p>

          {error && <div className="mt-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-200">{error}</div>}
          {success && <div className="mt-4 p-3 rounded-lg bg-emerald-50 text-emerald-700 text-sm border border-emerald-200">{success}</div>}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {isRegister && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Full Name</label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="mt-1 w-full px-3.5 py-2.5 border rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                    placeholder="Priya Patel"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Phone (10 digits)</label>
                    <input
                      required
                      type="text"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="mt-1 w-full px-3.5 py-2.5 border rounded-lg outline-none"
                      placeholder="9876543210"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Age</label>
                    <input
                      type="number"
                      value={form.age}
                      onChange={(e) => setForm({ ...form, age: e.target.value })}
                      className="mt-1 w-full px-3.5 py-2.5 border rounded-lg outline-none"
                      placeholder="25"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700">Email address</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full px-3.5 py-2.5 border rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Password</label>
              <input
                required
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="mt-1 w-full px-3.5 py-2.5 border rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                placeholder="••••••••"
              />
            </div>

            <button
              disabled={loading}
              type="submit"
              className="w-full py-3 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-lg transition"
            >
              {loading ? 'Please wait...' : isRegister ? 'Register ->' : 'Sign In ->'}
            </button>
          </form>

          <div className="mt-5 text-center text-sm text-slate-600">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setError('');
              }}
              className="text-teal-700 font-semibold hover:underline"
            >
              {isRegister ? 'Sign In' : 'Register as Patient'}
            </button>
          </div>

          <div className="mt-6 p-3.5 rounded-lg bg-teal-50 border border-teal-100 text-xs text-teal-900">
            <p className="font-semibold">Demo Credentials (Seeded):</p>
            <p className="mt-1">Patient: priya@medicare.in / patient123</p>
            <p>Doctor: dr.rao@medicare.in / doctor123</p>
            <p>Pharmacist: pharma@medicare.in / pharma123</p>
            <p>Admin: admin@medicare.in / admin123</p>
          </div>
        </div>
      </div>
    </div>
  );
}