import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  LayoutGrid,
  Loader2,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SweetyLogo from './SweetyLogo';

function getUserInitials(name) {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() || '').join('') || 'U';
}

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutGrid },
  { to: '/logbook', label: 'Logbook', icon: BookOpen },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
];

function AppHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
    navigate('/login', { replace: true });
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-[#e3f6f1] text-[#006d5b]'
        : 'text-[#4f6662] hover:bg-[#f1f8f6] hover:text-[#0f2b29]'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-[#e2eeea] bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <SweetyLogo />

          {/* Desktop center nav */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className={navLinkClass}>
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </nav>

          {/* User avatar dropdown */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Account menu"
              className="inline-flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 text-left transition-colors hover:bg-[#f1f8f6] focus:outline-none focus:ring-2 focus:ring-[#007a66] cursor-pointer"
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#dff3ee] text-xs font-bold text-[#006d5b]"
                aria-hidden="true"
              >
                {getUserInitials(user?.name)}
              </span>
              <span className="max-w-[120px] truncate text-sm font-semibold text-[#0f2b29] sm:max-w-[160px]">
                {user?.name}
              </span>
              <ChevronDown
                className={`h-4 w-4 text-[#627774] transition-transform ${
                  menuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#e2eeea] bg-white p-2 shadow-xl"
              >
                <div className="border-b border-[#eef4f2] px-3 py-2.5">
                  <p className="truncate text-sm font-bold text-[#0f2b29]">
                    {user?.name}
                  </p>
                  <p className="truncate text-xs text-[#627774]">
                    {user?.email}
                  </p>
                </div>

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-500 cursor-pointer"
                >
                  {loggingOut ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogOut className="h-4 w-4" />
                  )}
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile 3-tab nav */}
        <nav
          aria-label="Mobile navigation"
          className="mt-3 grid grid-cols-3 gap-1.5 border-t border-[#eef4f2] pt-2.5 md:hidden"
        >
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[13px] font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#e3f6f1] text-[#006d5b]'
                    : 'text-[#4f6662] hover:bg-[#f1f8f6]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}

export default AppHeader;
