import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, HelpCircle, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getVotesForDate, submitVote } from '../services/reports';
import type { VoteResponse, WeatherReport } from '../types';

const voteOptions: Array<{ response: VoteResponse; icon: typeof Check; className: string }> = [
  { response: 'Yes', icon: Check, className: 'bg-emerald-500 text-slate-950 hover:bg-emerald-400' },
  { response: 'Maybe', icon: HelpCircle, className: 'bg-yellow-400 text-slate-950 hover:bg-yellow-300' },
  { response: 'No', icon: X, className: 'bg-red-500 text-white hover:bg-red-400' },
];

export default function VotePanel({ report }: { report: WeatherReport }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [success, setSuccess] = useState(false);
  const { data: votes = [] } = useQuery({
    queryKey: ['votes', report.report_date],
    queryFn: () => getVotesForDate(report.report_date),
  });

  const myVote = votes.find((vote) => vote.user_id === user?.id);
  const mutation = useMutation({
    mutationFn: (response: VoteResponse) => submitVote(report, user!.id, response),
    onSuccess: () => {
      setSuccess(true);
      window.setTimeout(() => setSuccess(false), 1400);
      queryClient.invalidateQueries({ queryKey: ['votes', report.report_date] });
    },
  });

  return (
    <section className="glass-card p-4 sm:p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-black text-white">Will you play badminton today?</h2>
          <p className="text-sm text-slate-300">
            {myVote ? `You answered ${myVote.response}. You can update it today.` : 'Pick your response for today.'}
          </p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {voteOptions.map((option) => {
          const Icon = option.icon;
          const selected = myVote?.response === option.response;
          return (
            <motion.button
              key={option.response}
              className={`btn h-[3.25rem] px-2 text-xs sm:h-14 sm:px-4 sm:text-sm ${option.className} ${selected ? 'glow-selected ring-4 ring-white/20' : ''}`}
              disabled={mutation.isPending}
              onClick={() => mutation.mutate(option.response)}
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
            >
              <Icon size={18} />
              {option.response.toUpperCase()}
            </motion.button>
          );
        })}
      </div>
      {report.score === 'Poor' && (
        <p className="mt-3 rounded-md border border-red-300/25 bg-red-400/10 p-3 text-sm font-bold text-red-100">Looks like an indoor day.</p>
      )}
      <AnimatePresence>
        {success && (
          <motion.p
            className="mt-3 rounded-md border border-emerald-300/30 bg-emerald-400/15 p-3 text-sm font-bold text-emerald-200"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
          >
            Vote locked in. Realtime counters updated.
          </motion.p>
        )}
      </AnimatePresence>
    </section>
  );
}
