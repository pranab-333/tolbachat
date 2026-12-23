import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext.jsx';

const rs = (n) => `Rs ${Number(n).toLocaleString('en-IN')}`;
const key = (user) => `cart:${user.phone}`;
const read = (user) => {
  try { return JSON.parse(localStorage.getItem(key(user))) || []; } catch { return []; }
};
const write = (user, items) => localStorage.setItem(key(user), JSON.stringify(items));

export const addToCart = (user, item) => {
  write(user, [...read(user).filter((i) => i.id !== item.id), item]);
  toast.success('Added to cart');
};

export default function Cart() {
  const { user } = useAuth();
  const [items, setItems] = useState(() => read(user));
  const [busy, setBusy] = useState(false);
  const update = (next) => { write(user, next); setItems(next); };
  const total = items.reduce((sum, i) => sum + i.qty * i.price, 0);

  const confirmOrder = async () => {
    if (!window.confirm(`Confirm your order of ${rs(total)}?`)) return;
    setBusy(true);
    const failed = [];
    for (const i of items) {
      try {
        await api.post(`/groups/${i.id}/join`, { qty: i.qty });
      } catch {
        failed.push(i);
      }
    }
    update(failed);
    setBusy(false);
    if (failed.length === 0) toast.success('Order confirmed');
  };

  return (
    <>
      <h1 className="text-3xl font-extrabold">Your cart</h1>
      {items.length === 0 && <p className="mt-3">Your cart is empty. <Link to="/" className="underline">See deals</Link></p>}
      {items.map((i) => (
        <div key={i.id} className="my-3 flex items-center justify-between rounded-xl bg-white p-4 shadow">
          <div>
            <h2 className="font-bold">{i.name}, {i.unit}</h2>
            <p>{i.qty} × {rs(i.price)} = {rs(i.qty * i.price)}</p>
          </div>
          <button className="font-semibold text-red-700" disabled={busy} onClick={() => update(items.filter((x) => x.id !== i.id))}>Remove</button>
        </div>
      ))}
      {items.length > 0 && (
        <div className="mt-4 rounded-xl bg-white p-4 shadow">
          <p className="mb-3 text-xl font-bold">Total: {rs(total)}</p>
          <button className="btn w-full" disabled={busy} onClick={confirmOrder}>{busy ? 'Confirming…' : 'Confirm order'}</button>
        </div>
      )}
    </>
  );
}