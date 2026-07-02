import { Save } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

export default function Profile() {
  const { profile, refreshProfile } = useAuth();
  const [name, setName] = useState(profile?.full_name ?? profile?.name ?? '');
  const [status, setStatus] = useState('');

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!profile) return;
    setStatus('');
    const { error } = await supabase.from('profiles').update({ name }).eq('id', profile.id);
    if (error) {
      setStatus(error.message);
      return;
    }
    await refreshProfile();
    setStatus('Profile updated.');
  };

  return (
    <div className="max-w-2xl space-y-4">
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-emerald-300">Profile</p>
        <h2 className="text-2xl font-black text-white">Your player details</h2>
      </div>
      <form className="panel space-y-4 p-4 sm:p-5" onSubmit={save}>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-slate-200">Name</span>
          <input className="field" value={name} onChange={(event) => setName(event.target.value)} required />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-slate-200">Email</span>
          <input className="field" value={profile?.email ?? ''} disabled />
        </label>
        <button className="btn btn-primary w-full sm:w-auto">
          <Save size={17} />
          Save profile
        </button>
        {status && <p className="text-sm font-semibold text-slate-300">{status}</p>}
      </form>
    </div>
  );
}
