import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, Plus, LayoutDashboard, GitBranch } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F766E] text-white shadow-hairline">
            <GitBranch className="h-4 w-4" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900">
            ProjectProof
          </span>
        </Link>

        {user ? (
          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/dashboard"
              className={`pp-btn-ghost ${isActive('/dashboard') ? 'bg-slate-100 text-slate-900' : ''}`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <Link to="/projects/new" className="pp-btn-primary py-2">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add Repository</span>
              <span className="sm:hidden">Add</span>
            </Link>
            <div className="mx-1 hidden h-5 w-px bg-slate-200 md:block" />
            <span className="hidden text-sm font-medium text-slate-600 md:block">
              {user.name}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="pp-btn-ghost text-slate-500 hover:text-rose-600"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </nav>
        ) : (
          <nav className="flex items-center gap-2 sm:gap-3">
            <Link to="/login" className="pp-btn-ghost">
              Sign in
            </Link>
            <Link to="/register" className="pp-btn-primary py-2">
              Get Started
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
