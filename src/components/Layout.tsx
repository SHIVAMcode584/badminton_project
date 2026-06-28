import { Activity, CalendarClock, LogOut, Settings, UserRound, UsersRound } from 'lucide-react';
import { motion } from 'framer-motion';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AnimatedBackground from './AnimatedBackground';
import NotificationBell from './NotificationBell';

const navItems = [
  { to: '/', label: 'Home', icon: Activity },
  { to: '/', label: 'Attendance', icon: UsersRound },
  { to: '/history', label: 'History', icon: CalendarClock },
  { to: '/profile', label: 'Profile', icon: UserRound },
  { to: '/settings', label: 'Admin', icon: Settings },
];

export default function Layout() {
  const { isAdmin, profile, signOut } = useAuth();
  const mobileNavItems = navItems.filter((item) => item.label !== 'Admin' || isAdmin);

  return (
    <div className="min-h-screen pb-28 text-white lg:pb-0">
      <AnimatedBackground />
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B1020]/70 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-3 sm:px-4">
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-[0.22em] text-emerald-300">CourtCast</p>
            <h1 className="truncate text-sm font-black text-white sm:text-xl">Know the weather. Gather the squad.</h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <NotificationBell />
            <button className="btn btn-secondary h-10 w-10 px-0" onClick={signOut} aria-label="Sign out">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-4 px-3 py-4 sm:px-4 sm:py-5 lg:grid-cols-[240px_1fr]">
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

        <motion.main initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <Outlet />
        </motion.main>
      </div>

      <nav
        className="fixed inset-x-3 bottom-3 z-40 grid rounded-lg border border-white/[0.12] bg-[#0B1020]/85 p-2 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-2xl lg:hidden"
        style={{ gridTemplateColumns: `repeat(${mobileNavItems.length}, minmax(0, 1fr))` }}
      >
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          if (item.label === 'Attendance') {
            return (
              <a
                key={`${item.label}-mobile`}
                href="/#attendance"
                className="grid place-items-center gap-1 rounded-md px-2 py-2 text-[11px] font-bold text-slate-300 transition"
              >
                <Icon size={18} />
                {item.label}
              </a>
            );
          }
          return (
            <NavLink
              key={`${item.label}-mobile`}
              to={item.to}
              className={({ isActive }) =>
                `grid place-items-center gap-1 rounded-md px-2 py-2 text-[11px] font-bold transition ${
                  isActive ? 'bg-emerald-400 text-slate-950' : 'text-slate-300'
                }`
              }
            >
              <Icon size={18} />
              {item.label}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
