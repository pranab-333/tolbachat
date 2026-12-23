import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';
const rs = (n) => `Rs ${Number(n).toLocaleString('en-IN')}`;

export default function MyOrders() {
  const [orders, setOrders] = useState(null);
  const load = () => api.get('/groups/mine').then((r) => setOrders(r.data)).catch(() => setOrders([]));
  useEffect(() => { load(); }, []);

  const cancel = async (id) => {
    if (!window.confirm('Cancel this order?')) return;
    try {
      await api.delete(`/groups/${id}/join`);
      toast.success('Order cancelled');
    } catch {
      // the error message is shown by api.js
    }
    load();
  };

  if (!orders) return <p>Loading your orders…</p>;

  return (
    <>
      <h1 className="text-3xl font-extrabold">My orders</h1>
      {orders.length === 0 && <p>You have not joined a deal yet.</p>}
      {orders.map(({ qty, group }) => {
        const p = group.product;
        const full = group.joined_qty >= group.target_qty;
        const closed = new Date(group.deadline) < new Date();
        const left = group.target_qty - group.joined_qty;
        const status = full ? 'Group full' : closed ? 'Closed before filling up' : `Waiting: ${left} units left`;
        const redButton = 'mt-2 rounded border border-red-700 px-3 py-1 font-semibold text-red-700';
        return (
          <article key={group.id} className="border-b border-ink/20 py-4">
            <h2 className="text-xl font-semibold">{p.name}, {p.unit}</h2>
            <p>{p.wholesaler.name}, {p.wholesaler.area}</p>
            <p>You ordered {qty}. Total {rs(qty * p.group_price)}.</p>
            <p>You save {rs(qty * (p.retail_price - p.group_price))}.</p>
            <p className="font-semibold">{status}</p>
            {!full && !closed && (
              <button className={redButton} onClick={() => cancel(group.id)}>
                Cancel order
              </button>
            )}
          </article>
        );
      })}
    </>
  );
}