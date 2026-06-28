import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { getNotifications, markNotificationsRead } from '../services/reports';

export default function NotificationBell() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const channelId = useRef(Math.random().toString(36).slice(2));

  const { data = [] } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => getNotifications(user!.id),
    enabled: Boolean(user),
  });

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`notifications-${user.id}-${channelId.current}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, () =>
        queryClient.invalidateQueries({ queryKey: ['notifications', user.id] }),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient, user]);

  const readMutation = useMutation({
    mutationFn: () => markNotificationsRead(user!.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] }),
  });

  const unread = data.filter((item) => !item.is_read).length;

  return (
    <div className="relative">
      <button
        className="btn btn-secondary relative h-10 w-10 px-0"
        aria-label="Notifications"
        onClick={() => {
          setOpen((value) => !value);
          if (unread > 0) readMutation.mutate();
        }}
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white shadow-[0_0_24px_rgba(239,68,68,0.8)]">
            {unread}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <>
            <motion.button
              className="fixed inset-0 z-40 bg-black/30"
              aria-label="Close notifications"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              className="fixed bottom-0 right-0 top-0 z-50 w-full max-w-sm border-l border-white/[0.12] bg-[#0B1020]/90 p-3 shadow-[0_24px_100px_rgba(0,0,0,0.6)] backdrop-blur-2xl sm:p-4"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 280, damping: 32 }}
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.18em] text-sky-300">Notifications</p>
                  <h2 className="text-xl font-black text-white">Squad updates</h2>
                </div>
                <button className="btn btn-secondary h-10 w-10 px-0" onClick={() => setOpen(false)} aria-label="Close notifications">
                  <X size={18} />
                </button>
              </div>
              <div className="max-h-[calc(100vh-100px)] space-y-3 overflow-auto">
                {data.length === 0 ? (
                  <p className="glass-card p-4 text-sm text-slate-300">No notifications yet.</p>
                ) : (
                  data.map((item) => (
                    <motion.div key={item.id} className="glass-card p-3 sm:p-4" whileHover={{ y: -2 }}>
                      <p className="text-sm font-bold text-white">{item.title}</p>
                      <p className="mt-1 text-sm text-slate-300">{item.message}</p>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
