import { useState } from 'react';
const rs = (n) => `Rs ${Number(n).toLocaleString('en-IN')}`;

export default function GroupOrderCard({ group, canJoin, onJoin }) {
  const [qty, setQty] = useState(1);
  const { product: p, joined_qty, target_qty, deadline } = group;
  const left = target_qty - joined_qty;
  return (
    <article className="border-b border-ink/20 py-5">
      <h2 className="text-xl font-semibold">{p.name}, {p.unit}</h2>
      <p>{p.wholesaler.name}, {p.wholesaler.area}. Closes {new Date(deadline).toLocaleDateString('en-GB')}.</p>
      <p className="my-2"><strong className="text-2xl">{rs(p.group_price)}</strong> <s>{rs(p.retail_price)}</s>. You save {rs(p.retail_price - p.group_price)} per unit.</p>
      <progress className="h-3 w-full accent-marigold" value={joined_qty} max={target_qty} />
      <p>{left ? `${joined_qty} of ${target_qty} filled, ${left} left` : 'Group full'}</p>
      {canJoin && left > 0 && (
        <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); onJoin(group.id, qty); }}>
          <input aria-label="Quantity" className="field !w-24" type="number" min="1" max={left} value={qty} onChange={(e) => setQty(e.target.value)} />
          <button className="btn">Join group</button>
        </form>
      )}
    </article>
  );
}
