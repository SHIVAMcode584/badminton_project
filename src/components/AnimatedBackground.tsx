import { motion } from 'framer-motion';

const particles = Array.from({ length: 18 }, (_, index) => ({
  id: index,
  left: `${(index * 37) % 100}%`,
  top: `${(index * 53) % 100}%`,
  delay: (index % 6) * 0.35,
}));

export default function AnimatedBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0B1020]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(34,197,94,0.28),transparent_32%),radial-gradient(circle_at_80%_0%,rgba(56,189,248,0.24),transparent_30%),linear-gradient(135deg,#0B1020_0%,#101A33_50%,#07111F_100%)]" />
      <motion.div
        className="absolute left-[-10%] top-16 h-28 w-[120%] rounded-full bg-white/[0.08] blur-3xl"
        animate={{ x: ['-8%', '8%', '-8%'], opacity: [0.24, 0.42, 0.24] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute left-[10%] top-36 h-20 w-72 rounded-full bg-sky-300/10 blur-2xl"
        animate={{ x: [0, 80, 0], y: [0, 12, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute right-[8%] top-28 h-24 w-96 rounded-full bg-emerald-300/10 blur-2xl"
        animate={{ x: [0, -70, 0], y: [0, -10, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
      />
      {particles.map((particle) => (
        <motion.span
          key={particle.id}
          className="absolute h-1 w-1 rounded-full bg-white/40 shadow-[0_0_18px_rgba(255,255,255,0.5)]"
          style={{ left: particle.left, top: particle.top }}
          animate={{ y: [0, -26, 0], opacity: [0.15, 0.7, 0.15], scale: [0.8, 1.5, 0.8] }}
          transition={{ duration: 5 + (particle.id % 5), delay: particle.delay, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}
