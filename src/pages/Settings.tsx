import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CloudRain, MapPin, SlidersHorizontal, ThermometerSun, Wind } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import ErrorState from '../components/ui/ErrorState';
import LoadingState from '../components/ui/LoadingState';
import { useAuth } from '../context/AuthContext';
import { generateTodayReport, getProfiles, getSettings, updateSettings } from '../services/reports';
import type { Settings as SettingsType } from '../types';

type NumericSettingKey = {
  [K in keyof SettingsType]: SettingsType[K] extends number ? K : never;
}[keyof SettingsType];

const settingGroups: Array<{
  title: string;
  icon: typeof SlidersHorizontal;
  fields: Array<[NumericSettingKey, string, string]>;
}> = [
  {
    title: 'Very Good range',
    icon: ThermometerSun,
    fields: [
      ['very_good_min_temp', 'Min temperature', 'deg C'],
      ['very_good_max_temp', 'Max temperature', 'deg C'],
      ['very_good_max_humidity', 'Max humidity', '%'],
      ['very_good_max_rain', 'Max rain chance', '%'],
      ['very_good_max_wind', 'Max wind speed', 'km/h'],
    ],
  },
  {
    title: 'Good range',
    icon: Wind,
    fields: [
      ['good_temp_margin', 'Temperature margin', 'deg C margin'],
      ['good_max_humidity', 'Max humidity', '%'],
      ['good_max_rain', 'Max rain chance', '%'],
      ['good_max_wind', 'Max wind speed', 'km/h'],
    ],
  },
  {
    title: 'Average range',
    icon: CloudRain,
    fields: [
      ['average_max_rain', 'Max rain chance', '%'],
      ['average_max_wind', 'Max wind speed', 'km/h'],
    ],
  },
  {
    title: 'Location coordinates',
    icon: MapPin,
    fields: [
      ['latitude', 'Latitude', 'decimal degrees'],
      ['longitude', 'Longitude', 'decimal degrees'],
    ],
  },
];

const numericFields = settingGroups.flatMap((group) => group.fields.map(([field]) => field));

export default function Settings() {
  const { isAdmin, user } = useAuth();
  const queryClient = useQueryClient();
  const settingsQuery = useQuery({ queryKey: ['settings'], queryFn: getSettings });
  const usersQuery = useQuery({ queryKey: ['profiles'], queryFn: getProfiles });

  const saveMutation = useMutation({
    mutationFn: updateSettings,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['settings'] }),
  });

  const triggerMutation = useMutation({
    mutationFn: () => generateTodayReport(user!.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['today-report'] }),
  });

  if (!isAdmin) return <Navigate to="/" replace />;
  if (settingsQuery.isLoading) return <LoadingState label="Loading admin settings" />;
  if (settingsQuery.isError) return <ErrorState message={settingsQuery.error.message} />;

  const settings = settingsQuery.data as SettingsType;

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const next: SettingsType = { ...settings };
    next.location_name = String(formData.get('location_name') ?? settings.location_name);
    numericFields.forEach((field) => {
      next[field] = Number(formData.get(field));
    });
    saveMutation.mutate(next);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-emerald-300">Admin</p>
          <h2 className="text-2xl font-black text-white">Weather thresholds</h2>
        </div>
        <button className="btn btn-primary w-full sm:w-auto" onClick={() => triggerMutation.mutate()} disabled={triggerMutation.isPending}>
          Trigger weather analysis
        </button>
      </div>

      <form className="space-y-5" onSubmit={submit}>
        <section className="panel p-5">
          <div className="mb-4 flex items-start gap-2 sm:items-center">
            <div className="grid h-10 w-10 place-items-center rounded-md bg-emerald-400/15 text-emerald-300">
              <MapPin size={20} />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">Court location</h3>
              <p className="text-sm text-slate-300">Weather is fetched for these coordinates.</p>
            </div>
          </div>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-slate-200">Location name</span>
            <input className="field" name="location_name" defaultValue={settings.location_name} />
          </label>
        </section>

        {settingGroups.map((group) => {
          const Icon = group.icon;
          return (
            <section key={group.title} className="panel p-5">
              <div className="mb-4 flex items-start gap-2 sm:items-center">
                <div className="grid h-10 w-10 place-items-center rounded-md bg-emerald-400/15 text-emerald-300">
                  <Icon size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white">{group.title}</h3>
                  {group.title === 'Average range' && (
                    <p className="text-sm text-slate-300">Anything above these rain or wind limits is scored Poor.</p>
                  )}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {group.fields.map(([field, label, suffix]) => (
                  <label key={field} className="block">
                    <span className="mb-1 block text-sm font-semibold text-slate-200">{label}</span>
                    <div className="flex min-h-11 overflow-hidden rounded-md border border-white/[0.12] bg-white/[0.08] focus-within:ring-2 focus-within:ring-emerald-300/30">
                      <input
                        className="w-full border-0 bg-transparent px-3 py-2 text-sm text-white outline-none"
                        name={field}
                        type="number"
                        step="0.1"
                        defaultValue={String(settings[field])}
                      />
                      <span className="grid w-24 shrink-0 place-items-center border-l border-white/10 bg-white/[0.08] px-2 text-center text-[11px] font-bold leading-tight text-slate-300 sm:text-xs">
                        {suffix}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
            </section>
          );
        })}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <button className="btn btn-primary w-full sm:w-auto" disabled={saveMutation.isPending}>
            Save admin settings
          </button>
          {saveMutation.isSuccess && <p className="text-sm font-semibold text-emerald-300">Settings saved.</p>}
          {saveMutation.isError && <p className="text-sm font-semibold text-red-300">{saveMutation.error.message}</p>}
        </div>
      </form>

      <section className="panel p-5">
        <h3 className="text-lg font-black text-white">All users</h3>
        <div className="mt-3 divide-y divide-white/10">
          {(usersQuery.data ?? []).map((item) => (
            <div key={item.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{item.full_name || 'Player'}</p>
                <p className="truncate text-xs text-slate-400">{item.email}</p>
              </div>
              <span className="w-fit rounded-full border border-white/[0.12] bg-white/10 px-3 py-1 text-xs font-bold text-slate-200">{item.is_admin ? 'Admin' : 'User'}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
