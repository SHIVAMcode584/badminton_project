import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { UsersRound } from 'lucide-react';
import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { getVotesForDate } from '../services/reports';
import type { VoteResponse } from '../types';

const responses: VoteResponse[] = ['Yes', 'Maybe', 'No'];
const readinessTarget = 20;

const responseStyles: Record<VoteResponse, string> = {
  Yes: 'bg-emerald-400/15 text-emerald-200 ring-emerald-300/30',
  Maybe: 'bg-yellow-300/15 text-yellow-200 ring-yellow-300/30',
  No: 'bg-red-400/15 text-red-200 ring-red-300/30',
};

const counterStyles: Record<VoteResponse, string> = {
  Yes: 'from-emerald-400/25 to-emerald-400/5 text-emerald-200',
  Maybe: 'from-yellow-300/25 to-yellow-300/5 text-yellow-200',
  No: 'from-red-400/25 to-red-400/5 text-red-200',
};

export default function AttendanceLive({ date }: { date: string }) {
  const queryClient = useQueryClient();
  const { data: votes = [] } = useQuery({
    queryKey: ['votes', date],
    queryFn: () => getVotesForDate(date),
  });

  useEffect(() => {
    const channel = supabase
      .channel(`daily-votes-${date}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'daily_votes', filter: `vote_date=eq.${date}` }, () => {
        queryClient.invalidateQueries({ queryKey: ['votes', date] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [date, queryClient]);

  const counts = responses.reduce(
    (acc, response) => ({ ...acc, [response]: votes.filter((vote) => vote.response === response).length }),
    {} as Record<VoteResponse, number>,
  );
  const readyCount = counts.Yes;
  const readiness = Math.min(100, Math.round((readyCount / readinessTarget) * 100));
  const needed = Math.max(0, readinessTarget - readyCount);
  const matchNeed = Math.max(0, 8 - readyCount);
  const message = readyCount >= 8 ? 'Enough players for doubles matches.' : `Need ${matchNeed} more players.`;

  return (
    <section className="glass-card p-4 sm:p-5">
      <div className="mb-4 flex items-start gap-2 sm:items-center">
        <div className="grid h-10 w-10 place-items-center rounded-md bg-emerald-400/15 text-emerald-300">
          <UsersRound size={20} />
        </div>
        <div>
          <h2 className="text-lg font-black text-white">Live attendance</h2>
          <p className="text-sm text-slate-300">Updates appear instantly as friends vote.</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {responses.map((response) => (
          <motion.div
            key={response}
            className={`min-w-0 rounded-md border border-white/10 bg-gradient-to-br ${counterStyles[response]} p-2 text-center sm:p-3`}
            layout
            whileHover={{ y: -2 }}
          >
            <p className="text-[9px] font-black uppercase tracking-[0.06em] sm:text-xs sm:tracking-[0.14em]">{response}</p>
            <motion.p
              key={counts[response]}
              className="text-2xl font-black leading-tight text-white sm:text-3xl"
              initial={{ y: 8, opacity: 0, scale: 0.94 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
            >
              {counts[response]}
            </motion.p>
          </motion.div>
        ))}
      </div>

      <div className="mt-4 rounded-md border border-white/10 bg-white/[0.08] p-3 sm:p-4">
        <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-black text-white">
              {readyCount} / {readinessTarget} Players Ready
            </p>
            <p className="text-xs text-slate-300">{message}</p>
          </div>
          <p className="text-2xl font-black text-emerald-300 sm:text-right">{readiness}%</p>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-sky-400 shadow-[0_0_28px_rgba(34,197,94,0.45)]"
            initial={{ width: 0 }}
            animate={{ width: `${readiness}%` }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          />
        </div>
        {needed > 0 && <p className="mt-2 text-xs font-semibold text-slate-400">{needed} spots left for a full squad target.</p>}
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {votes.length === 0 ? (
          <p className="rounded-md border border-dashed border-white/[0.12] p-4 text-sm text-slate-300 sm:col-span-2">Be the first to join today's game.</p>
        ) : (
          votes.map((vote) => {
            const name = vote.profiles?.full_name || vote.profiles?.name || vote.profiles?.email || 'Player';
            return (
              <motion.div key={vote.id} className="min-w-0 rounded-md border border-white/10 bg-white/[0.08] p-3" layout whileHover={{ y: -2 }}>
                <div className="flex min-w-0 items-center gap-3">
                  {vote.profiles?.avatar_url ? (
                    <img className="h-10 w-10 shrink-0 rounded-full object-cover" src={vote.profiles.avatar_url} alt="" />
                  ) : (
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-sky-400 text-sm font-black text-slate-950">
                      {name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-white">{name}</p>
                    <span className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-black ring-1 ${responseStyles[vote.response]}`}>
                      {vote.response}
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </section>
  );
}
