import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext.jsx';
import GroupOrderCard from '../../components/shopkeeper/GroupOrderCard.jsx';
import AddProduct from '../wholesaler/AddProduct.jsx';

export default function GroupOrders() {
  const { user } = useAuth();
  const [groups, setGroups] = useState(null);
  const load = () => api.get('/groups').then((r) => setGroups(r.data)).catch(() => setGroups([]));
  useEffect(() => { load(); }, []);
  const join = async (id, qty) => {
    await api.post(`/groups/${id}/join`, { qty });
    toast.success('Joined');
    load();
  };
  const seller = user.role === 'wholesaler';
  return (
    <>
      {seller && <AddProduct onAdded={load} />}
      <h1 className="mt-4 text-3xl font-extrabold">{seller ? 'Your deals' : 'Open group deals'}</h1>
      {!groups && <p>Loading deals…</p>}
      {groups?.length === 0 && <p>No deals to show yet.</p>}
      {groups?.map((g) => <GroupOrderCard key={g.id} group={g} canJoin={!seller} onJoin={join} />)}
    </>
  );
}
