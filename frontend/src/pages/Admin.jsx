import { useEffect, useState } from 'react';
import api from '../services/api';

export default function Admin() {
  const [data, setData] = useState(null);
  useEffect(() => {
    api.get('/groups/admin').then((r) => setData(r.data)).catch(() => setData({ users: [], deals: [] }));
  }, []);
  if (!data) return <p>Loading…</p>;

  const { users, deals } = data;
  const count = (role) => users.filter((u) => u.role === role).length;
  const stats = [['Shops', count('shopkeeper')], ['Wholesalers', count('wholesaler')], ['Deals', deals.length]];
  const status = (d) => d.joined_qty >= d.target_qty ? 'Filled' : new Date(d.deadline) < new Date() ? 'Closed' : 'Open';
  const table = 'w-full text-left text-sm';
  const box = 'overflow-x-auto rounded-2xl bg-white p-4 shadow';

  return (
    <>
      <h1 className="text-3xl font-extrabold">Admin</h1>
      <div className="my-4 grid gap-3 sm:grid-cols-3">
        {stats.map(([label, number]) => (
          <div key={label} className="rounded-2xl bg-white p-4 shadow">
            <p className="text-sm text-gray-500">{label}</p>
            <p className="text-3xl font-extrabold">{number}</p>
          </div>
        ))}
      </div>

      <h2 className="mb-2 mt-6 text-xl font-bold">Users</h2>
      <div className={box}>
        <table className={table}>
          <thead><tr className="border-b"><th className="py-2">Name</th><th>Phone</th><th>Area</th><th>Role</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b"><td className="py-2">{u.name}</td><td>{u.phone}</td><td>{u.area}</td><td>{u.role}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mb-2 mt-6 text-xl font-bold">Deals</h2>
      <div className={box}>
        <table className={table}>
          <thead><tr className="border-b"><th className="py-2">Product</th><th>Wholesaler</th><th>Filled</th><th>Status</th></tr></thead>
          <tbody>
            {deals.map((d) => (
              <tr key={d.id} className="border-b">
                <td className="py-2">{d.product.name}, {d.product.unit}</td>
                <td>{d.product.wholesaler.name}</td>
                <td>{d.joined_qty} of {d.target_qty}</td>
                <td>{status(d)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}