import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { addToCart } from '../../pages/shopkeeper/Cart.jsx';
const rs = (n) => `Rs ${Number(n).toLocaleString('en-IN')}`;

export default function GroupOrderCard({ group, canJoin }) {
  const { user } = useAuth();
  const [qty, setQty] = useState(1);
  const { product: p, joined_qty, target_qty, deadline } = group;
  const left = target_qty - joined_qty;
  const time = new Date(deadline) - new Date();
  const days = Math.ceil(time / 864e5);
  const status = left <= 0 ? 'Filled' : time < 0 ? 'Closed' : 'Open';
  const color = { Open: 'bg-green-600', Filled: 'bg-blue-600', Closed: 'bg-gray-500' }[status];
  const message = status === 'Open' ? `${left} more needed · ${days} ${days === 1 ? 'day' : 'days'} left`
    : status === 'Filled' ? 'Group is full' : 'This deal has closed';
  const off = Math.round((1 - p.group_price / p.retail_price) * 100);
  const step = (n) => setQty(Math.min(left, Math.max(1, qty + n)));
  const add = () => addToCart(user, { id: group.id, name: p.name, unit: p.unit, price: Number(p.group_price), qty });

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-lg">
      <div className="relative flex h-40 items-center justify-center bg-gray-50">
        {p.image_url
          ? <img src={p.image_url} alt={p.name} className="h-full w-full object-contain p-3" />
          : <span className="text-6xl font-extrabold uppercase text-gray-300">{p.name[0]}</span>}
        <span className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold text-white ${color}`}>{status}</span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h2 className="text-lg font-bold capitalize">{p.name}</h2>
        <p className="text-sm text-gray-500">{p.unit} · {p.wholesaler.name}, {p.wholesaler.area}</p>
        <p className="mt-2"><strong className="text-2xl">{rs(p.group_price)}</strong> <s className="text-gray-400">{rs(p.retail_price)}</s> <span className="text-sm font-semibold text-green-700">{off}% off</span></p>
        <p className="mt-1 text-sm text-gray-700">{message}</p>
        {canJoin && status === 'Open' && (
          <div className="mt-auto flex items-center gap-2 pt-3">
            <div className="flex items-center rounded-lg border">
              <button className="h-10 w-8 text-xl" onClick={() => step(-1)} aria-label="Less">−</button>
              <span className="w-8 text-center font-semibold">{qty}</span>
              <button className="h-10 w-8 text-xl" onClick={() => step(1)} aria-label="More">+</button>
            </div>
            <button className="btn flex-1" onClick={add}>Add to cart</button>
          </div>
        )}
      </div>
    </article>
  );
}