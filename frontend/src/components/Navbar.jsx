import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Calendar, LogOut, Menu, ShieldCheck, Ticket, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const navLinkClass = ({ isActive }) =>
  `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white border border-transparent'
  }`;

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!isAuthenticated) {
    return null;
  }

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 text-white font-bold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-600/30">
              <Ticket className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-lg">StagePass</span>
          </Link>

          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1.5">
            <NavLink to="/" end className={navLinkClass}>
              <Calendar className="h-4 w-4" aria-hidden="true" />
              Events
            </NavLink>
            <NavLink to="/bookings" className={navLinkClass}>
              <Ticket className="h-4 w-4" aria-hidden="true" />
              My Bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Admin Panel
              </NavLink>
            )}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm font-medium text-slate-100 leading-tight">{user?.name}</p>
            <span className="inline-block rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider text-indigo-300">
              {user?.role}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Logout
          </button>
        </div>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-950 px-4 py-3 space-y-2">
          <div className="flex flex-col gap-1">
            <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <Calendar className="h-4 w-4" aria-hidden="true" />
              Events
            </NavLink>
            <NavLink
              to="/bookings"
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              My Bookings
            </NavLink>
            {isAdmin && (
              <NavLink
                to="/admin"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Admin Panel
              </NavLink>
            )}
          </div>
          <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-100">{user?.name}</p>
              <p className="text-xs uppercase text-indigo-300">{user?.role}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-200"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Logout
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

