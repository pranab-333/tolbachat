import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext.jsx';

export default function Auth({ register }) {
  const { save } = useAuth();
  const submit = async (e) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.target));
    const { data } = await api.post(`/auth/${register ? 'register' : 'login'}`, values);
    save(data);
  };
  return (
    <form onSubmit={submit} className="mx-auto mt-8 max-w-sm space-y-3">
      <h1 className="text-3xl font-extrabold">Buy together, pay wholesale</h1>
      {register && <>
        <input className="field" name="name" placeholder="Shop or business name" required />
        <input className="field" name="area" placeholder="Tole / area" required />
        <select className="field" name="role">
          <option value="shopkeeper">I run a shop</option>
          <option value="wholesaler">I am a wholesaler</option>
        </select>
      </>}
      <input className="field" name="phone" inputMode="numeric" pattern="9[0-9]{9}" placeholder="Mobile number (98XXXXXXXX)" required />
      <input className="field" name="password" type="password" minLength={8} placeholder="Password" required />
      <button className="btn w-full">{register ? 'Create account' : 'Log in'}</button>
      <Link className="block underline" to={register ? '/login' : '/register'}>
        {register ? 'I already have an account' : 'Create an account'}
      </Link>
    </form>
  );
}
