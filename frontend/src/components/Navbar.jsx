import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  GitCompareArrows,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useCompare } from '../context/CompareContext';
import { useSocket } from '../context/SocketContext';
import { useTheme } from '../context/ThemeContext';
import api from '../utils/api';
import { formatRelativeDate } from '../utils/listings';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { compareIds } = useCompare();
  const { unreadNotifications, setUnreadNotifications } = useSocket();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const notifRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!user) return;
    api
      .get('/notifications')
      .then(({ data }) => {
        setNotifications(data.items || []);
        setUnreadNotifications(data.unreadCount || 0);
      })
      .catch(() => {});
  }, [user?.id]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadNotifications(0);
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => location.pathname === path;

  const navLinks = [
    { to: '/browse', label: 'Explore' },
    { to: '/analytics', label: 'Market Insights' },
    { to: '/compare', label: compareIds.length ? `Compare (${compareIds.length})` : 'Compare' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-700 text-white shadow-sm">
            <Building2 className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-extrabold tracking-tight">
            Rent<span className="text-brand-700">Ease</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {navLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                isActive(item.to)
                  ? 'bg-brand-50 text-brand-800'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right actions */}
        <div className="hidden items-center gap-2 md:flex">
          <button
            type="button"
            onClick={toggleTheme}
            className="btn-ghost px-2.5"
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </button>

          {user ? (
            <>
              {user.role === 'landlord' && (
                <Link to="/create-listing" className="btn-primary py-2 text-xs">
                  <Plus className="h-4 w-4" />
                  List Property
                </Link>
              )}

              <Link
                to="/messages"
                className="btn-ghost relative px-2.5"
                aria-label="Messages"
                title="Messages"
              >
                <MessageSquare className="h-4 w-4" />
              </Link>

              {/* Notifications */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  className="btn-ghost relative px-2.5"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotifications > 0 && (
                    <span className="absolute right-1.5 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-700 px-1 text-[10px] font-bold text-white">
                      {unreadNotifications > 9 ? '9+' : unreadNotifications}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                      <span className="text-sm font-semibold text-slate-900">Notifications</span>
                      {unreadNotifications > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="text-xs font-medium text-brand-700 hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-6 text-center text-xs text-slate-500">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.slice(0, 10).map((n) => (
                          <Link
                            key={n._id}
                            to={n.link || '/dashboard'}
                            onClick={() => setNotifOpen(false)}
                            className={`block px-4 py-3 text-left transition hover:bg-slate-50 ${
                              !n.read ? 'bg-brand-50/40' : ''
                            }`}
                          >
                            <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                            <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{n.body}</p>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {formatRelativeDate(n.createdAt)}
                            </p>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {user.role === 'admin' ? (
                <Link to="/admin" className="btn-secondary py-2 text-xs">
                  <Shield className="h-4 w-4 text-brand-700" />
                  Admin
                </Link>
              ) : (
                <Link to="/dashboard" className="btn-secondary py-2 text-xs">
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="btn-ghost px-2.5 text-slate-500 hover:text-rose-600"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">
                Sign in
              </Link>
              <Link to="/signup" className="btn-primary">
                Get started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            <Link to="/browse" className="btn-ghost justify-start">
              Explore Properties
            </Link>
            <Link to="/analytics" className="btn-ghost justify-start">
              Market Insights
            </Link>
            <Link to="/compare" className="btn-ghost justify-start">
              <GitCompareArrows className="h-4 w-4" />
              Compare ({compareIds.length})
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="btn-ghost justify-start"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
              {isDark ? 'Light mode' : 'Dark mode'}
            </button>

            {user ? (
              <>
                <div className="my-2 border-t border-slate-100" />
                {user.role === 'landlord' && (
                  <Link to="/create-listing" className="btn-primary w-full justify-center">
                    <Plus className="h-4 w-4" />
                    List Property
                  </Link>
                )}
                <Link to={user.role === 'admin' ? '/admin' : '/dashboard'} className="btn-ghost justify-start">
                  {user.role === 'admin' ? <Shield className="h-4 w-4" /> : <LayoutDashboard className="h-4 w-4" />}
                  {user.role === 'admin' ? 'Admin Operations' : 'Dashboard'}
                </Link>
                <Link to="/messages" className="btn-ghost justify-start">
                  <MessageSquare className="h-4 w-4" />
                  Messages
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-ghost justify-start text-rose-600"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out ({user.name})
                </button>
              </>
            ) : (
              <div className="mt-2 flex flex-col gap-2">
                <Link to="/login" className="btn-secondary w-full">
                  Sign in
                </Link>
                <Link to="/signup" className="btn-primary w-full">
                  Create account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
