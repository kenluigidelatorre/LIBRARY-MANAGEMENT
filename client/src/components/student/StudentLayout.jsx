import { useEffect, useState } from 'react';
import {
  NavLink,
  Outlet,
  useNavigate,
  useLocation,
} from 'react-router-dom';

import {
  LayoutDashboard,
  Search,
  ClipboardList,
  Bookmark,
  BookMarked,
  RotateCcw,
  Wallet,
  UserRound,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

import BrandEmblem from '../common/BrandEmblem';
import ToastContainer from '../common/ToastContainer';
import { useAuth } from '../../context/AuthContext';

const NAV_ITEMS = [
  {
    to: '/student',
    label: 'Dashboard',
    icon: LayoutDashboard,
    end: true,
  },
  {
    to: '/student/books',
    label: 'Browse Books',
    icon: Search,
  },
  {
    to: '/student/borrow-requests',
    label: 'Borrow Requests',
    icon: ClipboardList,
  },
  {
    to: '/student/reservations',
    label: 'Reservations',
    icon: Bookmark,
  },
  {
    to: '/student/loans',
    label: 'My Loans',
    icon: BookMarked,
  },
  {
    to: '/student/returns',
    label: 'Return Requests',
    icon: RotateCcw,
  },
  {
    to: '/student/fines',
    label: 'My Fines',
    icon: Wallet,
  },
  {
    to: '/student/profile',
    label: 'My Profile',
    icon: UserRound,
  },
];

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Close mobile sidebar after navigating.
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    setSidebarOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-shell">
      {/* Mobile sidebar overlay */}
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      {/* Student Sidebar */}
      <aside
        className={`sidebar ${sidebarOpen ? 'open' : ''}`}
        aria-label="Student navigation"
      >
        <div className="flex items-center justify-between pr-3">
          <NavLink
            to="/student"
            className="sidebar-brand flex-1"
            onClick={() => setSidebarOpen(false)}
          >
            <BrandEmblem size={38} />

            <div className="min-w-0">
              <div className="sidebar-brand-title">
                IDS Colleges
              </div>

              <div className="sidebar-brand-subtitle">
                Library Management System
              </div>
            </div>
          </NavLink>

          {/* Mobile close button */}
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden w-8 h-8 rounded-lg flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10"
          >
            <X size={18} />
          </button>
        </div>

        {/* Student Navigation */}
        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'active' : ''}`
              }
            >
              <Icon size={18} strokeWidth={2} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="sidebar-footer">
          <div className="px-3 mb-3 min-w-0">
            <p className="text-sm font-semibold text-white truncate">
              {user?.fullName || user?.name || 'Student'}
            </p>

            <p className="text-xs text-white/60 truncate">
              {user?.email || ''}
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="sidebar-link w-full text-left bg-transparent border-0"
          >
            <LogOut size={18} strokeWidth={2} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-wrapper">

        {/* Student Header */}
        <header className="top-header">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
              className="mobile-menu-btn"
            >
              <Menu size={20} />
            </button>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#111827]">
                Student Portal
              </p>

              <p className="text-xs text-[#6B7280] hidden sm:block">
                Library Management System
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#158F50] text-white flex items-center justify-center text-sm font-bold shrink-0">
              {(user?.fullName || user?.name || 'S')
                .charAt(0)
                .toUpperCase()}
            </div>

            <div className="hidden sm:block min-w-0">
              <p className="text-[13px] font-semibold text-[#111827] truncate">
                {user?.fullName || user?.name || 'Student'}
              </p>

              <p className="text-[11px] text-[#6B7280]">
                Student Account
              </p>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="page-content">
          <Outlet />
        </main>
      </div>

      <ToastContainer />
    </div>
  );
}