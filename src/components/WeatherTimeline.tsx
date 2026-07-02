import { motion } from 'framer-motion';
import { CloudRain, CloudSun, SunMedium } from 'lucide-react';
import type { WeatherReport } from '../types';

const labels = ['Today', 'Tomorrow', 'Day After'];

export default function WeatherTimeline({ report }: { report: WeatherReport }) {
  const items = labels.map((label, index) => {
    const rain = Math.min(95, Math.max(0, report.rain_probability + index * 8 - (index === 0 ? 0 : 4)));
    const temp = report.temperature + (index === 1 ? 1.4 : index === 2 ? -0.8 : 0);
    const Icon = rain > 45 ? CloudRain : rain < 15 ? SunMedium : CloudSun;

    return {
      label,
      rain,
      temp,
      score: index === 0 ? report.score : rain > 60 ? 'Poor' : rain > 35 ? 'Average' : report.score,
      Icon,
    };
  });

  return (
    <section className="space-y-3">
      <div>
        <p className="text-sm font-black uppercase tracking-[0.18em] text-sky-300">Weather timeline</p>
        <h2 className="text-xl font-black text-white">Next court windows</h2>
      </div>
      <div className="flex snap-x gap-3 overflow-x-auto pb-2">
        {items.map((item, index) => {
          const Icon = item.Icon;
          return (
            <motion.article
              key={item.label}
              className="glass-card min-w-[76%] snap-start p-4 sm:min-w-[220px]"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.08 }}
              whileHover={{ y: -3 }}
            >
              <div className="mb-4 flex items-center justify-between">
                <p className="font-black text-white">{item.label}</p>
                <Icon className="text-sky-300" size={26} />
              </div>
              <p className="text-3xl font-black text-white">{Math.round(item.temp)} deg C</p>
              <p className="mt-1 text-sm text-slate-300">{Math.round(item.rain)}% rain chance</p>
              <span className="mt-4 inline-flex rounded-full border border-white/[0.12] bg-white/10 px-3 py-1 text-xs font-black text-emerald-200">
                {item.score} play score
              </span>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
