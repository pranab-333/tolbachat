import { useEffect, useState } from 'react';
import api from '../../services/api';
const rs = (n) => `Rs ${Number(n).toLocaleString('en-IN')}`;

export default function MyOrders() {
  const [orders, setOrders] = useState(null);
  useEffect(() => { api.get('/groups/mine').then((r) => setOrders(r.data)).catch(() => setOrders([])); }, []);
  if (!orders) return <p>Loading your orders…</p>;
  return (
    <>
      <h1 className="text-3xl font-extrabold">My orders</h1>
      {orders.length === 0 && <p>You have not joined a deal yet.</p>}
      {orders.map(({ qty, group }) => {
        const p = group.product;
        const full = group.joined_qty >= group.target_qty;
        const closed = new Date(group.deadline) < new Date();
        return (
          <article key={group.id} className="border-b border-ink/20 py-4">
            <h2 className="text-xl font-semibold">{p.name}, {p.unit}</h2>
            <p>{p.wholesaler.name}, {p.wholesaler.area}</p>
            <p>You ordered {qty}. Total {rs(qty * p.group_price)}. You save {rs(qty * (p.retail_price - p.group_price))}.</p>
            <p className="font-semibold">{full ? 'Group full' : closed ? 'Closed before filling up' : `Waiting: ${group.target_qty - group.joined_qty} units left`}</p>
          </article>
        );
      })}
    </>
  );
}
