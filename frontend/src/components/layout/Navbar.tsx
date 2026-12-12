import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Drama, Ticket, Shield, UserCheck, LogOut, LogIn } from 'lucide-react';
import { useI18n } from '../../i18n';
import { useAuth } from '../../hooks/useAuth';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';

export const Navbar: React.FC = () => {
  const { t } = useI18n();
  const { user, isAuthenticated, isAdmin, isOperator, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-velvet-800/40 bg-velvet-950 text-ivory-50 shadow-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-ivory-50 transition hover:opacity-90"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 text-slate-950 shadow">
            <Drama className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <span className="font-display block text-xl font-bold tracking-tight text-gold-300">
              {t('brand')}
            </span>
            <span className="block text-[11px] uppercase tracking-widest text-ivory-200/75">
              {t('tagline')}
            </span>
          </div>
        </Link>

        <nav
          aria-label="Navigazione principale"
          className="flex flex-wrap items-center gap-2 sm:gap-4"
        >
          <NavLink
            to="/"
            className={({ isActive }) =>
              `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-velvet-800 text-gold-300'
                  : 'text-ivory-100 hover:bg-velvet-900'
              }`
            }
          >
            {t('nav.catalog')}
          </NavLink>

          {isAuthenticated && (
            <NavLink
              to="/my-bookings"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-velvet-800 text-gold-300'
                    : 'text-ivory-100 hover:bg-velvet-900'
                }`
              }
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              {t('nav.myBookings')}
            </NavLink>
          )}

          {isOperator && (
            <NavLink
              to="/operator"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-velvet-800 text-gold-300'
                    : 'text-ivory-100 hover:bg-velvet-900'
                }`
              }
            >
              <UserCheck className="h-4 w-4" aria-hidden="true" />
              {t('nav.operator')}
            </NavLink>
          )}

          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-velvet-800 text-gold-300'
                    : 'text-ivory-100 hover:bg-velvet-900'
                }`
              }
            >
              <Shield className="h-4 w-4" aria-hidden="true" />
              {t('nav.admin')}
            </NavLink>
          )}

          <LanguageSwitcher />

          {isAuthenticated ? (
            <div className="flex items-center gap-2 border-l border-velvet-800 pl-3">
              <span className="hidden text-xs text-ivory-200 md:inline">
                {user?.firstName} ({user?.role})
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-lg bg-velvet-800 px-3 py-1.5 text-xs font-semibold text-ivory-100 hover:bg-velvet-700"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                {t('nav.logout')}
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-gold-500 px-3.5 py-1.5 text-sm font-semibold text-slate-950 transition hover:bg-gold-400"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {t('nav.login')}
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
};
