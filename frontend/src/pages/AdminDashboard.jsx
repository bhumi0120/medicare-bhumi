import { useCallback, useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../api/axios';
import { useAuth } from '../context/useAuth';

export default function AdminDashboard() {
  const { user, logoutUser } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [loadError, setLoadError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [dashboard, usersResponse] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/users'),
      ]);
      const data = dashboard.data;
      setAnalytics({
        ...data.kpis,
        bySpecialization: data.deptStats.map(({ name, value }) => ({ specialization: name, count: value })),
      });
      setUsers(usersResponse.data);
      setLoadError('');
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Could not load admin dashboard.');
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(loadData);
  }, [loadData]);

  const toggleUser = async (id) => {
    try {
      await api.patch(`/admin/users/${id}/toggle`);
      await loadData();
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Could not update user status.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-teal-900 text-white px-6 py-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold">+ MediCare — Admin Dashboard</h1>
          <p className="text-xs text-teal-200">{user?.name}</p>
        </div>
        <button onClick={logoutUser} className="px-4 py-1.5 bg-teal-700 rounded-lg text-sm">Logout</button>
      </header>

      <div className="max-w-6xl mx-auto p-6 space-y-8">
        {loadError && <p role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{loadError}</p>}
        {analytics && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border"><p className="text-xs text-slate-500">Total Patients</p><p className="text-2xl font-bold mt-1">{analytics.totalPatients}</p></div>
              <div className="bg-white p-5 rounded-xl border"><p className="text-xs text-slate-500">Total Doctors</p><p className="text-2xl font-bold mt-1">{analytics.totalDoctors}</p></div>
              <div className="bg-white p-5 rounded-xl border"><p className="text-xs text-slate-500">Appointments</p><p className="text-2xl font-bold mt-1">{analytics.totalAppointments}</p></div>
              <div className="bg-white p-5 rounded-xl border"><p className="text-xs text-slate-500">Total Revenue</p><p className="text-2xl font-bold mt-1 text-teal-700">₹{analytics.totalRevenue}</p></div>
            </div>

            <div className="bg-white p-6 rounded-xl border">
              <h3 className="font-bold mb-4">Appointments by Specialization</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.bySpecialization || []}>
                    <XAxis dataKey="specialization" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0f766e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}

        <div>
          <h3 className="font-bold text-lg mb-3">User Management</h3>
          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-3">Name</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-t">
                    <td className="p-3 font-medium">{u.name}</td>
                    <td className="p-3">{u.email}</td>
                    <td className="p-3">{u.role}</td>
                    <td className="p-3">{u.is_active ? 'Active' : 'Deactivated'}</td>
                    <td className="p-3">
                      <button onClick={() => toggleUser(u.id)} className="px-3 py-1 bg-slate-800 text-white rounded text-xs">
                        {u.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}