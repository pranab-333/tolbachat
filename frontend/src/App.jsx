import { useState } from 'react';
import { Routes, Route, Navigate, NavLink } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Auth from './pages/Auth.jsx';
import Admin from './pages/Admin.jsx';
import MyOrders from './pages/shopkeeper/MyOrders.jsx';
import GroupOrders from './pages/shopkeeper/GroupOrders.jsx';
import Cart from './pages/shopkeeper/Cart.jsx';
import Buyers from './pages/wholesaler/Buyers.jsx';

const paths = {
  menu: 'M4 6h16M4 12h16M4 18h16',
  deals: 'M3 12V4h8l10 10-7 7L3 12zM7.5 8h.01',
  cart: 'M3 4h2l3 11h10l3-8H6M9 20h.01M18 20h.01',
  orders: 'M3 7l9-4 9 4v10l-9 4-9-4V7zM3 7l9 4 9-4M12 11v10',
  buyers: 'M16 20v-2a4 4 0 00-8 0v2M12 10a3 3 0 100-6 3 3 0 000 6z',
  admin: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z',
  logout: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
};

const Icon = ({ name }) => (
  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>
);

const roles = { shopkeeper: 'Shopkeeper', wholesaler: 'Wholesaler', admin: 'Admin' };

export default function App() {
  const { user, save } = useAuth();
  const [open, setOpen] = useState(window.innerWidth > 640);
  const [showInfo, setShowInfo] = useState(false);

  const isAdmin = user?.role === 'admin';
  const links = isAdmin ? [['/admin', 'admin', 'Admin']] : [['/', 'deals', 'Deals']];
  if (user?.role === 'shopkeeper') links.push(['/cart', 'cart', 'Cart'], ['/my-orders', 'orders', 'My orders']);
  if (user?.role === 'wholesaler') links.push(['/buyers', 'buyers', 'Buyer list']);
  const item = `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${open ? '' : 'justify-center'}`;
  const quiet = 'text-gray-300 hover:bg-white/10 hover:text-white';
  const name = user?.name || 'My account';

  return (
    <div className="flex min-h-screen">
      {user && (
        <aside className={`sticky top-0 flex h-screen shrink-0 flex-col bg-ink p-3 text-white shadow-xl transition-all ${open ? 'w-64' : 'w-20'}`}>
          <div className={`flex items-center border-b border-white/10 pb-3 ${open ? 'justify-between' : 'justify-center'}`}>
            {open && (
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-marigold text-lg font-extrabold text-ink">T</span>
                <div>
                  <p className="font-extrabold leading-tight">TolBachat</p>
                  <p className="text-xs text-gray-400" lang="ne">टोलबचत</p>
                </div>
              </div>
            )}
            <button className="rounded-lg p-2 text-gray-300 hover:bg-white/10" onClick={() => setOpen(!open)} aria-label="Open or close menu">
              <Icon name="menu" />
            </button>
          </div>

          <nav className="mt-4 space-y-1">
            {links.map(([to, icon, label]) => (
              <NavLink key={to} to={to} end title={label}
                className={({ isActive }) => `${item} ${isActive ? 'bg-marigold text-ink shadow' : quiet}`}>
                <Icon name={icon} />{open && label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto space-y-1 border-t border-white/10 pt-3">
            {showInfo && open && (
              <div className="rounded-xl bg-white/10 p-3 text-sm text-gray-200">
                {user.phone && <p>{user.phone}</p>}
                {user.area && <p>{user.area}</p>}
              </div>
            )}
            <button className={`${item} ${quiet}`} title="My account" onClick={() => { setShowInfo(open ? !showInfo : true); setOpen(true); }}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white font-bold text-ink">
                {name[0].toUpperCase()}
              </span>
              {open && (
                <span className="min-w-0 text-left">
                  <span className="block truncate text-white">{name}</span>
                  <span className="block text-xs text-gray-400">{roles[user.role]}</span>
                </span>
              )}
            </button>
            <button className={`${item} ${quiet}`} title="Log out" onClick={() => { setShowInfo(false); save(null); }}>
              <Icon name="logout" />{open && 'Log out'}
            </button>
          </div>
        </aside>
      )}

      <main className="mx-auto w-full min-w-0 max-w-4xl p-6">
        <Routes>
          <Route path="/" element={!user ? <Navigate to="/login" /> : isAdmin ? <Navigate to="/admin" /> : <GroupOrders />} />
          <Route path="/admin" element={isAdmin ? <Admin /> : <Navigate to="/" />} />
          <Route path="/cart" element={user?.role === 'shopkeeper' ? <Cart /> : <Navigate to="/" />} />
          <Route path="/my-orders" element={user?.role === 'shopkeeper' ? <MyOrders /> : <Navigate to="/" />} />
          <Route path="/buyers" element={user?.role === 'wholesaler' ? <Buyers /> : <Navigate to="/" />} />
          <Route path="/login" element={user ? <Navigate to="/" /> : <Auth key="in" />} />
          <Route path="/register" element={user ? <Navigate to="/" /> : <Auth key="up" register />} />
          <Route path="*" element={<p>Page not found. <NavLink to="/" className="underline">Go home</NavLink></p>} />
        </Routes>
      </main>
    </div>
  );
}