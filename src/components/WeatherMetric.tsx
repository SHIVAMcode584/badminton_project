import type { LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';

export default function WeatherMetric({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <motion.div className="min-w-0 rounded-md border border-white/10 bg-white/[0.08] p-3 backdrop-blur-xl sm:p-4" whileHover={{ y: -3, scale: 1.01 }}>
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-md bg-white/10 text-emerald-300 shadow-sm">
        <Icon size={19} />
      </div>
      <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400 sm:text-xs sm:tracking-[0.16em]">{label}</p>
      <p className="mt-1 break-words text-base font-black text-white sm:text-xl">{value}</p>
    </motion.div>
  );
}
