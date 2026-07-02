import { Activity, CalendarClock, LogOut, Settings, UserRound, UsersRound } from 'lucide-react';
import { motion } from 'framer-motion';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AnimatedBackground from './AnimatedBackground';
import NotificationBell from './NotificationBell';

const navItems = [
  { to: '/', label: 'Home', shortLabel: 'Home', icon: Activity },
  { to: '/', label: 'Attendance', shortLabel: 'Attend', icon: UsersRound },
  { to: '/history', label: 'History', shortLabel: 'History', icon: CalendarClock },
  { to: '/profile', label: 'Profile', shortLabel: 'Profile', icon: UserRound },
  { to: '/settings', label: 'Admin', shortLabel: 'Admin', icon: Settings },
];

export default function Layout() {
  const { isAdmin, profile, signOut } = useAuth();
  const mobileNavItems = navItems.filter((item) => item.label !== 'Admin' || isAdmin);

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden pb-[calc(6.25rem+env(safe-area-inset-bottom))] text-white lg:pb-0">
      <AnimatedBackground />
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B1020]/80 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2.5 sm:px-4 sm:py-3">
          <div className="min-w-0">
            <p className="text-[11px] font-black uppercase tracking-[0.18em] text-emerald-300 sm:text-xs sm:tracking-[0.22em]">CourtCast</p>
            <h1 className="truncate text-[15px] font-black leading-tight text-white sm:text-xl">Today&apos;s badminton call</h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <NotificationBell />
            <button className="btn btn-secondary h-10 w-10 px-0" onClick={signOut} aria-label="Sign out">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl gap-4 overflow-x-hidden px-3 py-3 sm:px-4 sm:py-5 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="panel sticky top-24 hidden h-fit p-2 lg:block">
          <div className="mb-2 px-3 py-2">
            <p className="truncate text-sm font-bold text-white">{profile?.full_name || profile?.name || 'Player'}</p>
            <p className="truncate text-xs text-slate-400">{profile?.email}</p>
          </div>
          <nav className="grid gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const hidden = item.to === '/settings' && !isAdmin;
              if (hidden) return null;
              if (item.label === 'Attendance') {
                return (
                  <a
                    key={`${item.label}-${item.to}`}
                    href="/#attendance"
                    className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-bold text-slate-300 transition hover:bg-white/10 hover:text-white"
                  >
                    <Icon size={18} />
                    {item.label}
                  </a>
                );
              }
              return (
                <NavLink
                  key={`${item.label}-${item.to}`}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-bold transition ${
                      isActive ? 'bg-emerald-400 text-slate-950 shadow-[0_16px_40px_rgba(34,197,94,0.25)]' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon size={18} />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </aside>

        <motion.main className="min-w-0" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <Outlet />
        </motion.main>
      </div>

      <nav className="mobile-tabbar" style={{ gridTemplateColumns: `repeat(${mobileNavItems.length}, minmax(0, 1fr))` }}>
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          if (item.label === 'Attendance') {
            return (
              <a
                key={`${item.label}-mobile`}
                href="/#attendance"
                className="mobile-tabbar-item text-slate-300"
              >
                <Icon size={18} />
                <span className="mobile-tabbar-label">{item.shortLabel}</span>
              </a>
            );
          }
          return (
            <NavLink
              key={`${item.label}-mobile`}
              to={item.to}
              className={({ isActive }) =>
                `mobile-tabbar-item ${
                  isActive ? 'bg-emerald-400 text-slate-950 shadow-[0_12px_28px_rgba(34,197,94,0.24)]' : 'text-slate-300'
                }`
              }
            >
              <Icon size={18} />
              <span className="mobile-tabbar-label">{item.shortLabel}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
