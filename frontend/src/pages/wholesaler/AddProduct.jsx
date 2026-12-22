import toast from 'react-hot-toast';
import api from '../../services/api';
const fields = [['name', 'Product name'], ['unit', 'Unit (e.g. 25 kg sack)'], ['retail_price', 'Usual price (Rs)', 'number'],
  ['group_price', 'Group price (Rs)', 'number'], ['target_qty', 'Units in the group', 'number'], ['days', 'Open for (days, up to 30)', 'number']];

export default function AddProduct({ onAdded }) {
  const submit = async (e) => {
    e.preventDefault();
    const form = e.target;
    await api.post('/groups', Object.fromEntries(new FormData(form)));
    toast.success('Deal published');
    form.reset();
    onAdded();
  };
  return (
    <form onSubmit={submit} className="grid gap-2 sm:grid-cols-2">
      {fields.map(([name, label, type = 'text']) => (
        <label key={name}>{label}<input className="field" name={name} type={type} min="1" step="any" required /></label>
      ))}
      <button className="btn sm:col-span-2">Publish deal</button>
    </form>
  );
}
