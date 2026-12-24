import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';

const rs = (n) => `Rs ${Number(n).toLocaleString('en-IN')}`;
const steps = ['Confirmed', 'On the way', 'Delivered'];

export default function Buyers() {
  const [deals, setDeals] = useState(null);
  const load = () => api.get('/groups/buyers').then(({ data }) => setDeals(data)).catch(() => setDeals([]));
  useEffect(() => { load(); }, []);

  const setStatus = async (id, status) => {
    if (!window.confirm(`Mark this deal as "${status}"?`)) return;
    await api.patch(`/groups/${id}/status`, { status });
    toast.success('Status updated');
    load();
  };

  if (!deals) return <p>Loading...</p>;

  return (
    <>
      <h1 className="text-3xl font-extrabold">Buyer list</h1>
      {deals.length === 0 && <p>You have no deals yet.</p>}
      {deals.map((deal) => {
        const filled = deal.buyers.reduce((sum, b) => sum + b.qty, 0);
        const done = steps.indexOf(deal.delivery_status);
        return (
          <section key={deal.id} className="my-4 rounded-2xl bg-white p-4 shadow">
            <h2 className="text-xl font-bold">{deal.product.name}, {deal.product.unit}</h2>
            <p>{filled} of {deal.target_qty} filled. Total {rs(filled * deal.product.group_price)}.</p>
            {deal.buyers.length === 0 && <p>No shops have joined yet.</p>}
            <ul className="mt-2 space-y-2">
              {deal.buyers.map((b) => (
                <li key={b.shop.phone}>
                  <strong>{b.shop.name}</strong>, {b.shop.area}, {b.shop.phone}
                  <br />
                  Send {b.qty}. Amount {rs(b.qty * deal.product.group_price)}.
                </li>
              ))}
            </ul>
            {filled >= deal.target_qty ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {steps.map((step, i) => (
                  <button key={step} disabled={i !== done + 1} onClick={() => setStatus(deal.id, step)}
                    className={`rounded-lg border px-3 py-1 text-sm font-semibold ${i <= done ? 'bg-green-700 text-white' : 'disabled:opacity-40'}`}>
                    {i <= done ? '✓ ' : ''}{step}
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-gray-500">You can update delivery when the group is full.</p>
            )}
          </section>
        );
      })}
    </>
  );
}