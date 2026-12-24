import { useEffect, useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext.jsx';
import GroupOrderCard from '../../components/shopkeeper/GroupOrderCard.jsx';
import AddProduct from '../wholesaler/AddProduct.jsx';

export default function GroupOrders() {
  const { user } = useAuth();
  const [groups, setGroups] = useState(null);
  const [search, setSearch] = useState('');
  const load = () => api.get('/groups').then((r) => setGroups(r.data)).catch(() => setGroups([]));
  useEffect(() => { load(); }, []);
  const seller = user.role === 'wholesaler';
  const shown = groups?.filter((g) => g.product.name.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <>
      {seller && <AddProduct onAdded={load} />}
      <h1 className="mt-4 text-3xl font-extrabold">{seller ? 'Your deals' : 'Open group deals'}</h1>
      <input className="field my-3" type="search" placeholder="Search product name" aria-label="Search product name"
        value={search} onChange={(e) => setSearch(e.target.value)} />
      {!groups && <p>Loading deals…</p>}
      {groups?.length === 0 && <p>No deals to show yet.</p>}
      {groups?.length > 0 && shown.length === 0 && <p>No deal matches your search.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown?.map((g) => <GroupOrderCard key={g.id} group={g} canJoin={!seller} />)}
      </div>
    </>
  );
}