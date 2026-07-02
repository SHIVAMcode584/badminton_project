import { useQuery } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { Filter } from 'lucide-react';
import { useState } from 'react';
import ErrorState from '../components/ui/ErrorState';
import LoadingState from '../components/ui/LoadingState';
import { scoreStyles } from '../lib/weatherAnalysis';
import { getHistory } from '../services/reports';
import type { WeatherScore } from '../types';

const filters: Array<'All' | WeatherScore> = ['All', 'Very Good', 'Good', 'Average', 'Poor'];

export default function History() {
  const [filter, setFilter] = useState<(typeof filters)[number]>('All');
  const { data = [], isLoading, isError, error } = useQuery({ queryKey: ['history'], queryFn: getHistory });

  if (isLoading) return <LoadingState label="Loading previous court days" />;
  if (isError) return <ErrorState message={error.message} />;

  const filtered = filter === 'All' ? data : data.filter((report) => report.score === filter);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-emerald-300">History</p>
          <h2 className="text-2xl font-black text-white">Attendance history</h2>
        </div>
        <div className="flex w-full items-center gap-2 overflow-x-auto rounded-lg border border-white/[0.12] bg-white/[0.08] p-1 backdrop-blur-2xl sm:w-auto">
          <Filter className="ml-2 shrink-0 text-slate-300" size={16} />
          {filters.map((item) => (
            <button
              key={item}
              className={`shrink-0 rounded-md px-3 py-2 text-xs font-black transition ${
                filter === item ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
              onClick={() => setFilter(item)}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <section className="glass-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-5 text-sm text-slate-300">No weather reports match this filter.</div>
        ) : (
          <>
          <div className="grid gap-3 p-3 sm:hidden">
            {filtered.map((report) => {
              const yesCount = report.votes.filter((vote) => vote.response === 'Yes').length;
              const style = scoreStyles[report.score];
              const outcome = yesCount >= 8 ? 'Played' : yesCount > 0 ? 'Short squad' : 'No game';
              const outcomeClass =
                yesCount >= 8
                  ? 'bg-emerald-400/15 text-emerald-100 ring-emerald-300/30'
                  : yesCount > 0
                    ? 'bg-yellow-300/15 text-yellow-100 ring-yellow-300/30'
                    : 'bg-red-400/15 text-red-100 ring-red-300/30';

              return (
                <article key={report.id} className="rounded-md border border-white/10 bg-white/[0.06] p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-black text-white">{format(parseISO(report.report_date), 'MMM d, yyyy')}</p>
                      <p className="text-xs text-slate-400">{format(parseISO(report.report_date), 'EEEE')}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-black ring-1 ${outcomeClass}`}>{outcome}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-black ring-1 ${style.accent} ${style.text} ${style.ring}`}>
                      {report.score}
                    </span>
                    <span className="rounded-full border border-white/[0.12] bg-white/10 px-3 py-1 text-xs font-black text-white">{yesCount} attending</span>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-400">
                    {report.temperature.toFixed(1)} deg C | {report.humidity.toFixed(0)}% humidity | {report.rain_probability.toFixed(0)}% rain
                  </p>
                </article>
              );
            })}
          </div>

          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.08] text-xs uppercase tracking-[0.16em] text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-black">Date</th>
                  <th className="px-4 py-3 font-black">Weather</th>
                  <th className="px-4 py-3 font-black">Players</th>
                  <th className="px-4 py-3 font-black">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filtered.map((report) => {
                  const yesCount = report.votes.filter((vote) => vote.response === 'Yes').length;
                  const style = scoreStyles[report.score];
                  const outcome = yesCount >= 8 ? 'Played' : yesCount > 0 ? 'Short squad' : 'No game';
                  const outcomeClass =
                    yesCount >= 8
                      ? 'bg-emerald-400/15 text-emerald-100 ring-emerald-300/30'
                      : yesCount > 0
                        ? 'bg-yellow-300/15 text-yellow-100 ring-yellow-300/30'
                        : 'bg-red-400/15 text-red-100 ring-red-300/30';

                  return (
                    <tr key={report.id} className="transition hover:bg-white/[0.06]">
                      <td className="px-4 py-4">
                        <p className="font-black text-white">{format(parseISO(report.report_date), 'MMM d, yyyy')}</p>
                        <p className="text-xs text-slate-400">{format(parseISO(report.report_date), 'EEEE')}</p>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-black ring-1 ${style.accent} ${style.text} ${style.ring}`}>
                          {report.score}
                        </span>
                        <p className="mt-2 text-xs text-slate-400">
                          {report.temperature.toFixed(1)} deg C | {report.humidity.toFixed(0)}% humidity | {report.rain_probability.toFixed(0)}% rain
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <span className="rounded-full border border-white/[0.12] bg-white/10 px-3 py-1 text-xs font-black text-white">{yesCount} attending</span>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`rounded-full px-3 py-1 text-xs font-black ring-1 ${outcomeClass}`}>{outcome}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>
    </div>
  );
}
