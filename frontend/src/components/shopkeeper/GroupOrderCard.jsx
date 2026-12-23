import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { addToCart } from '../../pages/shopkeeper/Cart.jsx';
const rs = (n) => `Rs ${Number(n).toLocaleString('en-IN')}`;

export default function GroupOrderCard({ group, canJoin }) {
  const { user } = useAuth();
  const [qty, setQty] = useState(1);
  const { product: p, joined_qty, target_qty, deadline } = group;
  const left = target_qty - joined_qty;
  const closed = new Date(deadline) < new Date();
  const status = left <= 0 ? 'Filled' : closed ? 'Closed' : 'Open';
  const color = { Open: 'bg-green-100 text-green-800', Filled: 'bg-blue-100 text-blue-800', Closed: 'bg-gray-200 text-gray-700' }[status];
  const add = (e) => {
    e.preventDefault();
    addToCart(user, { id: group.id, name: p.name, unit: p.unit, price: Number(p.group_price), qty: Number(qty) });
  };
  return (
    <article className="my-4 overflow-hidden rounded-2xl bg-white shadow-md sm:flex">
      {p.image_url
        ? <img src={p.image_url} alt={p.name} className="h-48 w-full object-cover sm:h-auto sm:w-56" />
        : <div className="flex h-48 w-full items-center justify-center bg-gray-100 text-5xl sm:h-auto sm:w-56">🛍️</div>}
      <div className="flex-1 p-4">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-xl font-bold">{p.name}, {p.unit}</h2>
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${color}`}>{status}</span>
        </div>
        <p className="text-sm text-gray-600">{p.wholesaler.name}, {p.wholesaler.area}. {closed ? 'Closed' : 'Closes'} {new Date(deadline).toLocaleDateString('en-GB')}.</p>
        <p className="my-2"><strong className="text-2xl">{rs(p.group_price)}</strong> <s className="text-gray-500">{rs(p.retail_price)}</s> <span className="font-semibold text-green-700">Save {rs(p.retail_price - p.group_price)}</span></p>
        <progress className="h-2 w-full accent-marigold" value={joined_qty} max={target_qty} />
        <p className="text-sm">{left > 0 ? `${joined_qty} of ${target_qty} filled, ${left} left` : 'Group full'}</p>
        {canJoin && status === 'Open' && (
          <form className="mt-3 flex gap-2" onSubmit={add}>
            <input aria-label="Quantity" className="field !w-24" type="number" min="1" max={left} value={qty} onChange={(e) => setQty(e.target.value)} />
            <button className="btn">Add to cart</button>
          </form>
        )}
      </div>
    </article>
  );
}