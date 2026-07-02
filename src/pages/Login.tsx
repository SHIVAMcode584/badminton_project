import { motion } from 'framer-motion';
import { Mail, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import AnimatedBackground from '../components/AnimatedBackground';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';

export default function Login() {
  const { user, signIn, signUp, signInWithGoogle } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'signup') {
        await signUp(email, password, fullName);
      } else {
        await signIn(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-3 py-4 text-white sm:px-4 sm:py-8">
      <AnimatedBackground />
      <motion.section
        className="grid w-full max-w-5xl overflow-hidden rounded-lg border border-white/[0.12] bg-white/[0.08] shadow-[0_18px_70px_rgba(0,0,0,0.42)] backdrop-blur-2xl sm:shadow-[0_24px_100px_rgba(0,0,0,0.45)] lg:grid-cols-[minmax(0,1fr)_420px]"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="relative overflow-hidden p-5 sm:p-10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(34,197,94,0.30),transparent_34%),radial-gradient(circle_at_85%_10%,rgba(56,189,248,0.24),transparent_34%)]" />
          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-300 sm:text-sm sm:tracking-[0.22em]">CourtCast</p>
            <h1 className="mt-4 max-w-xl text-3xl font-black leading-tight tracking-normal sm:mt-5 sm:text-5xl">Know the weather. Gather the squad.</h1>
            <div className="mt-5 grid gap-3 text-sm font-medium text-slate-200 sm:mt-8">
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 shrink-0" size={18} /> Weather scored from temperature, humidity, rain, and wind.
              </p>
              <p className="flex items-start gap-2">
                <Mail className="mt-0.5 shrink-0" size={18} /> Live attendance voting for your college group.
              </p>
            </div>
          </div>
        </div>

        <form className="border-t border-white/10 bg-[#0B1020]/50 p-5 sm:p-8 lg:border-l lg:border-t-0" onSubmit={submit}>
          <h2 className="text-2xl font-black text-white">{mode === 'login' ? 'Sign in' : 'Create account'}</h2>
          <p className="mt-1 text-sm text-slate-300">Use your college email or Google account.</p>
          {!isSupabaseConfigured && (
            <p className="mt-4 rounded-md border border-yellow-300/25 bg-yellow-300/15 p-3 text-sm font-semibold text-yellow-100">
              Add Supabase credentials to `.env` to enable authentication.
            </p>
          )}

          <div className="mt-6 space-y-3">
            {mode === 'signup' && (
              <label className="block">
                <span className="mb-1 block text-sm font-semibold text-slate-200">Name</span>
                <input className="field" value={fullName} onChange={(event) => setFullName(event.target.value)} required />
              </label>
            )}
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-slate-200">Email</span>
              <input className="field" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-slate-200">Password</span>
              <input className="field" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} required />
            </label>
          </div>

          {error && <p className="mt-4 rounded-md border border-red-300/25 bg-red-400/15 p-3 text-sm font-medium text-red-100">{error}</p>}

          <button className="btn btn-primary mt-5 w-full" disabled={loading || !isSupabaseConfigured}>
            {loading ? 'Working...' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
          <button className="btn btn-secondary mt-3 w-full" type="button" onClick={signInWithGoogle} disabled={!isSupabaseConfigured}>
            Continue with Google
          </button>
          <button className="mt-4 w-full text-sm font-semibold text-emerald-300" type="button" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
            {mode === 'login' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
          </button>
        </form>
      </motion.section>
    </main>
  );
}
