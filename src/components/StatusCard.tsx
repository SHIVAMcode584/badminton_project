import { motion } from 'framer-motion';
import { CloudRain, Droplets, ThermometerSun, Wind } from 'lucide-react';
import { scoreStyles } from '../lib/weatherAnalysis';
import type { WeatherReport } from '../types';
import WeatherMetric from './WeatherMetric';

const scoreMeta = {
  'Very Good': { emoji: '🟢', label: 'VERY GOOD', value: 92, color: '#22C55E' },
  Good: { emoji: '🟡', label: 'GOOD', value: 76, color: '#FACC15' },
  Average: { emoji: '🟠', label: 'AVERAGE', value: 52, color: '#FB923C' },
  Poor: { emoji: '🔴', label: 'POOR', value: 24, color: '#EF4444' },
} as const;

export default function StatusCard({ report }: { report: WeatherReport }) {
  const style = scoreStyles[report.score];
  const meta = scoreMeta[report.score];
  const circumference = 2 * Math.PI * 44;
  const offset = circumference - (meta.value / 100) * circumference;

  return (
    <motion.section
      className={`glass-card overflow-hidden ring-1 ${style.ring}`}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3 }}
      transition={{ duration: 0.4 }}
    >
      <div className="relative overflow-hidden px-5 py-5">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(34,197,94,0.28),transparent_32%),radial-gradient(circle_at_90%_20%,rgba(56,189,248,0.22),transparent_36%)]" />
        <div className="relative grid gap-5 sm:grid-cols-[1fr_128px] sm:items-center lg:grid-cols-[1fr_140px]">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-sky-200">{report.location_name}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-white/[0.12] bg-white/10 px-4 py-2 text-sm font-black text-white shadow-[0_0_30px_rgba(34,197,94,0.18)]">
                {meta.emoji} {meta.label}
              </span>
              <span className="text-sm font-semibold text-slate-300">Premium play forecast</span>
            </div>
            <h2 className="mt-5 text-4xl font-black tracking-normal text-white sm:text-6xl">{Math.round(report.temperature)}°C</h2>
            <p className="mt-3 max-w-2xl text-sm font-medium text-slate-200">{report.score_reason}</p>
          </div>
          <div className="relative mx-auto grid h-28 w-28 place-items-center sm:h-32 sm:w-32">
            <svg className="h-28 w-28 -rotate-90 sm:h-32 sm:w-32" viewBox="0 0 110 110" aria-hidden="true">
              <circle cx="55" cy="55" r="44" stroke="rgba(255,255,255,0.12)" strokeWidth="10" fill="none" />
              <motion.circle
                cx="55"
                cy="55"
                r="44"
                stroke={meta.color}
                strokeWidth="10"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: offset }}
                transition={{ duration: 1.1, ease: 'easeOut' }}
              />
            </svg>
            <div className="absolute text-center">
              <p className="text-3xl font-black text-white">{meta.value}</p>
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-300">Score</p>
            </div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 p-4 xl:grid-cols-4">
        <WeatherMetric icon={ThermometerSun} label="Temperature" value={`${report.temperature.toFixed(1)}°C`} />
        <WeatherMetric icon={Droplets} label="Humidity" value={`${report.humidity.toFixed(0)}%`} />
        <WeatherMetric icon={Wind} label="Wind speed" value={`${report.wind_speed.toFixed(1)} km/h`} />
        <WeatherMetric icon={CloudRain} label="Rain probability" value={`${report.rain_probability.toFixed(0)}%`} />
      </div>
    </motion.section>
  );
}
