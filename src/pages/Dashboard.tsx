import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { motion } from 'framer-motion';
import { CalendarDays, Clock3, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import AttendanceLive from '../components/AttendanceLive';
import StatusCard from '../components/StatusCard';
import VotePanel from '../components/VotePanel';
import WeatherTimeline from '../components/WeatherTimeline';
import ErrorState from '../components/ui/ErrorState';
import LoadingState from '../components/ui/LoadingState';
import { useAuth } from '../context/AuthContext';
import { generateTodayReport, getTodayReport } from '../services/reports';

export default function Dashboard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const reportQuery = useQuery({
    queryKey: ['today-report'],
    queryFn: async () => (await getTodayReport()) ?? generateTodayReport(user!.id),
    enabled: Boolean(user),
  });

  const refreshMutation = useMutation({
    mutationFn: () => generateTodayReport(user!.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['today-report'] }),
  });

  if (reportQuery.isLoading) return <LoadingState label="Analyzing today's weather" />;
  if (reportQuery.isError) return <ErrorState message={reportQuery.error.message} />;
  if (!reportQuery.data) return <ErrorState message="No report is available for today." />;

  const report = reportQuery.data;

  return (
    <div className="space-y-4 sm:space-y-5">
      <motion.section
        className="relative overflow-hidden rounded-lg border border-white/[0.12] bg-white/[0.08] px-4 py-5 shadow-[0_18px_60px_rgba(0,0,0,0.28)] backdrop-blur-2xl sm:px-8 sm:py-8 sm:text-center sm:shadow-[0_24px_90px_rgba(0,0,0,0.32)]"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(34,197,94,0.20),transparent_35%),radial-gradient(circle_at_80%_15%,rgba(56,189,248,0.24),transparent_32%)]" />
        <div className="relative mx-auto max-w-3xl">
          <div className="flex items-start justify-between gap-3 sm:block">
            <div className="min-w-0">
              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-emerald-300 sm:text-sm sm:tracking-[0.22em]">CourtCast</p>
              <h2 className="mt-2 text-2xl font-black leading-tight text-white sm:mt-3 sm:text-5xl">Today&apos;s court call</h2>
              <p className="mt-1 max-w-[18rem] text-sm font-semibold leading-snug text-slate-300 sm:mx-auto sm:mt-3 sm:max-w-none">
                Weather, attendance, and next play window.
              </p>
            </div>
            <button
              className="btn btn-secondary h-11 w-11 shrink-0 px-0 sm:hidden"
              onClick={() => refreshMutation.mutate()}
              disabled={refreshMutation.isPending}
              aria-label="Refresh weather"
            >
              <RefreshCw size={18} />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 text-sm font-bold text-slate-200 sm:mt-5 sm:flex sm:flex-wrap sm:items-center sm:justify-center">
            <span className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-white/[0.12] bg-white/10 px-3 py-2 text-center text-xs sm:rounded-full sm:px-4 sm:text-sm">
              <CalendarDays size={16} />
              {format(now, 'EEE, MMM d')}
            </span>
            <span className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-white/[0.12] bg-white/10 px-3 py-2 text-center text-xs sm:rounded-full sm:px-4 sm:text-sm">
              <Clock3 size={16} />
              {format(now, 'h:mm a')}
            </span>
          </div>
        </div>
      </motion.section>

      <div className="hidden justify-end sm:flex">
        <button className="btn btn-secondary" onClick={() => refreshMutation.mutate()} disabled={refreshMutation.isPending}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <StatusCard report={report} />
      <div id="attendance" className="grid scroll-mt-24 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <VotePanel report={report} />
        <AttendanceLive date={report.report_date} />
      </div>
      <WeatherTimeline report={report} />
    </div>
  );
}
