import { useEffect, useState } from 'react';
import api from '../../services/api';

const rs = (n) => `Rs ${Number(n).toLocaleString('en-IN')}`;

export default function Buyers() {
  const [deals, setDeals] = useState(null);

  useEffect(() => {
    api.get('/groups/buyers').then(({ data }) => setDeals(data));
  }, []);

  if (!deals) return <p>Loading...</p>;

  return (
    <>
      <h1 className="text-3xl font-extrabold">Buyer list</h1>
      {deals.length === 0 && <p>You have no deals yet.</p>}
      {deals.map((deal) => {
        const filled = deal.buyers.reduce((sum, b) => sum + b.qty, 0);
        return (
          <section key={deal.id} className="border-b py-4">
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
          </section>
        );
      })}
    </>
  );
}