import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';
const fields = [['name', 'Product name'], ['unit', 'Unit (e.g. 25 kg sack)'], ['retail_price', 'Usual price (Rs)', 'number'],
  ['group_price', 'Group price (Rs)', 'number'], ['target_qty', 'Units in the group', 'number'], ['days', 'Open for (days, up to 30)', 'number']];

// makes a big photo small before sending it
const shrink = async (file) => {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 800 / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.7);
};

export default function AddProduct({ onAdded }) {
  const [image, setImage] = useState('');
  const pick = async (e) => {
    const file = e.target.files[0];
    if (!file) return setImage('');
    try {
      setImage(await shrink(file));
    } catch {
      setImage('');
      toast.error('Please choose a JPG or PNG photo');
    }
  };
  const submit = async (e) => {
    e.preventDefault();
    const form = e.target;
    await api.post('/groups', { ...Object.fromEntries(new FormData(form)), image });
    toast.success('Deal published');
    form.reset();
    setImage('');
    onAdded();
  };
  return (
    <form onSubmit={submit} className="grid gap-2 sm:grid-cols-2">
      {fields.map(([name, label, type = 'text']) => (
        <label key={name}>{label}<input className="field" name={name} type={type} min="1" step="any" required /></label>
      ))}
      <label className="sm:col-span-2">Product photo (optional)
        <input className="field" type="file" accept="image/*" onChange={pick} />
      </label>
      {image && <img src={image} alt="Preview" className="h-32 w-32 rounded object-cover" />}
      <button className="btn sm:col-span-2">Publish deal</button>
    </form>
  );
}