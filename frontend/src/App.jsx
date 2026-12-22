import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Auth from './pages/Auth.jsx';
import MyOrders from './pages/shopkeeper/MyOrders.jsx';
import GroupOrders from './pages/shopkeeper/GroupOrders.jsx';
import Buyers from './pages/wholesaler/Buyers.jsx';

export default function App() {
  const { user, save } = useAuth();
  return (
    <>
      <header className="flex items-center justify-between bg-ink px-4 py-3 text-white">
        <Link to="/" className="text-2xl font-extrabold">TolBachat <span lang="ne">टोलबचत</span></Link>
        {user && (
          <nav className="flex gap-4">
            {user.role === 'shopkeeper' && <><Link to="/">Deals</Link><Link to="/my-orders">My orders</Link></>}
            {user.role === 'wholesaler' && <><Link to="/">Deals</Link><Link to="/buyers">Buyer list</Link></>}
            <button onClick={() => save(null)}>Log out</button>
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-4xl p-4">
        <Routes>
          <Route path="/" element={user ? <GroupOrders /> : <Navigate to="/login" />} />
          <Route path="/my-orders" element={user?.role === 'shopkeeper' ? <MyOrders /> : <Navigate to="/" />} />
          <Route path="/buyers" element={user?.role === 'wholesaler' ? <Buyers /> : <Navigate to="/" />} />
          <Route path="/login" element={user ? <Navigate to="/" /> : <Auth key="in" />} />
          <Route path="/register" element={user ? <Navigate to="/" /> : <Auth key="up" register />} />
          <Route path="*" element={<p>Page not found. <Link to="/" className="underline">Go home</Link></p>} />
        </Routes>
      </main>
    </>
  );
}