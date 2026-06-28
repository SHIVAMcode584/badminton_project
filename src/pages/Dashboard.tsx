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
    <div className="space-y-5">
      <motion.section
        className="relative overflow-hidden rounded-lg border border-white/[0.12] bg-white/[0.08] px-4 py-6 text-center shadow-[0_24px_90px_rgba(0,0,0,0.32)] backdrop-blur-2xl sm:px-8 sm:py-8"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(34,197,94,0.20),transparent_35%),radial-gradient(circle_at_80%_15%,rgba(56,189,248,0.24),transparent_32%)]" />
        <div className="relative mx-auto max-w-3xl">
          <p className="text-sm font-black uppercase tracking-[0.22em] text-emerald-300">🏸 CourtCast</p>
          <h2 className="mt-3 text-2xl font-black text-white sm:text-5xl">Know the weather. Gather the squad.</h2>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm font-bold text-slate-200">
            <span className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-white/10 px-3 py-2 text-xs sm:w-auto sm:px-4 sm:text-sm">
              <CalendarDays size={16} />
              {format(now, 'EEEE, MMM d, yyyy')}
            </span>
            <span className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-white/10 px-3 py-2 text-xs sm:w-auto sm:px-4 sm:text-sm">
              <Clock3 size={16} />
              {format(now, 'h:mm:ss a')}
            </span>
          </div>
        </div>
      </motion.section>

      <div className="flex justify-end">
        <button className="btn btn-secondary w-full sm:w-auto" onClick={() => refreshMutation.mutate()} disabled={refreshMutation.isPending}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <StatusCard report={report} />
      <div id="attendance" className="grid scroll-mt-28 gap-5 xl:grid-cols-[1fr_1fr]">
        <VotePanel report={report} />
        <AttendanceLive date={report.report_date} />
      </div>
      <WeatherTimeline report={report} />
    </div>
  );
}
