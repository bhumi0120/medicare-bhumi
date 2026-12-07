import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/useAuth';

export default function PharmacistDashboard() {
  const { user, logoutUser } = useAuth();
  const [orders, setOrders] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [ordersResponse, medicinesResponse] = await Promise.all([
        api.get('/pharmacy/orders'),
        api.get('/pharmacy/medicines'),
      ]);
      setOrders(ordersResponse.data);
      setMedicines(medicinesResponse.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load pharmacy dashboard.');
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(loadData);
  }, [loadData]);

  const markOrderDelivered = async (id) => {
    try {
      await api.patch(`/pharmacy/orders/${id}/status`, { status: 'DELIVERED' });
      setMsg(`Order #${id} marked as delivered.`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update order status.');
    }
  };

  const restockMed = async (id) => {
    const enteredQuantity = prompt('Enter quantity to add to stock:', '50');
    if (enteredQuantity === null) return;
    const quantity = Number(enteredQuantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      setError('Enter a whole number greater than zero.');
      return;
    }

    const medicine = medicines.find((item) => item.id === id);
    if (!medicine) {
      setError('Medicine not found. Refresh the inventory and try again.');
      return;
    }

    try {
      await api.put(`/pharmacy/medicines/${id}`, {
        name: medicine.name,
        category: medicine.category,
        price: medicine.price,
        stock: medicine.stock + quantity,
        expiry_date: medicine.expiry_date.slice(0, 10),
      });
      setMsg('Stock updated!');
      setError('');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update stock.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-teal-900 text-white px-6 py-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold">+ MediCare — Pharmacy Portal</h1>
          <p className="text-xs text-teal-200">{user?.name}</p>
        </div>
        <button onClick={logoutUser} className="px-4 py-1.5 bg-teal-700 rounded-lg text-sm">Logout</button>
      </header>

      <div className="max-w-6xl mx-auto p-6 space-y-8">
        {error && <p role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</p>}
        {msg && <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-sm">{msg}</div>}

        <div>
          <h2 className="font-bold text-lg mb-3">Medicine Orders ({orders.filter((order) => order.status === 'PENDING').length} pending)</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {orders.map((order) => (
              <div key={order.id} className="bg-white p-5 rounded-xl border shadow-sm">
                <div className="flex justify-between">
                  <div>
                    <h3 className="font-bold">Order #{order.id} — {order.patient_name}</h3>
                    <p className="text-xs text-slate-500">Status: {order.status} • Total: ₹{order.total_amount}</p>
                  </div>
                  {order.status === 'PENDING' && (
                    <button onClick={() => markOrderDelivered(order.id)} className="px-3.5 py-1.5 bg-teal-700 text-white text-xs font-semibold rounded-lg hover:bg-teal-800">
                      Mark Delivered
                    </button>
                  )}
                </div>
                <ul className="mt-3 text-xs space-y-1 text-slate-700">
                  {order.items?.map((item) => (
                    <li key={item.id}>{item.medicine_name} — Qty: <strong>{item.qty}</strong> (₹{item.price} each)</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="font-bold text-lg mb-3">Medicine Inventory</h2>
          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-3">Medicine</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Stock</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {medicines.map((m) => (
                  <tr key={m.id} className="border-t">
                    <td className="p-3 font-medium">{m.name}</td>
                    <td className="p-3">{m.category}</td>
                    <td className="p-3">₹{m.price}</td>
                    <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${m.stock < 15 ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                          {m.stock} units
                      </span>
                    </td>
                    <td className="p-3">
                      <button onClick={() => restockMed(m.id)} className="px-2.5 py-1 bg-slate-800 text-white rounded text-xs">+ Restock</button>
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