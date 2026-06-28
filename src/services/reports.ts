import { format } from 'date-fns';
import { analyzeWeather } from '../lib/weatherAnalysis';
import { supabase } from '../lib/supabase';
import type { DailyVote, Notification, Profile, Settings, VoteResponse, WeatherReport } from '../types';
import { fetchOpenMeteoWeather } from './weather';

export const todayKey = () => format(new Date(), 'yyyy-MM-dd');
type DbRow = Record<string, any>;

const defaultSettings = (): Settings => ({
  id: 1,
  very_good_min_temp: 20,
  very_good_max_temp: 30,
  very_good_max_humidity: 70,
  very_good_max_rain: 20,
  very_good_max_wind: 15,
  good_temp_margin: 5,
  good_max_humidity: 80,
  good_max_rain: 35,
  good_max_wind: 22,
  average_max_rain: 60,
  average_max_wind: 32,
  location_name: import.meta.env.VITE_DEFAULT_LOCATION_NAME || 'College Court',
  latitude: Number(import.meta.env.VITE_DEFAULT_LATITUDE || 28.6139),
  longitude: Number(import.meta.env.VITE_DEFAULT_LONGITUDE || 77.209),
  updated_at: new Date().toISOString(),
});

export async function getSettings(): Promise<Settings> {
  const { data, error } = await supabase.from('settings').select('*').limit(1).maybeSingle();
  if (error) {
    if (error.code === '42P01') {
      throw new Error('Supabase tables are missing. Run supabase/migrations/001_initial_schema.sql in your Supabase SQL editor.');
    }
    throw error;
  }

  return mapSettings(data);
}

export async function getTodayReport(): Promise<WeatherReport | null> {
  const { data, error } = await supabase.from('weather_reports').select('*').eq('report_date', todayKey()).maybeSingle();
  if (error) throw error;
  return data ? mapWeatherReport(data) : null;
}

export async function generateTodayReport(userId: string): Promise<WeatherReport> {
  const { data: existing, error: existingError } = await supabase
    .from('weather_reports')
    .select('*')
    .eq('report_date', todayKey())
    .maybeSingle();

  if (existingError) throw existingError;
  if (existing) return mapWeatherReport(existing);

  const settings = await getSettings();
  const weather = await fetchOpenMeteoWeather(settings.latitude, settings.longitude);
  const analysis = analyzeWeather(weather, settings);

  const compactPayload = {
    report_date: todayKey(),
    temperature: weather.temperature,
    humidity: weather.humidity,
    wind_speed: weather.windSpeed,
    rain_probability: weather.rainProbability,
    weather_score: analysis.score,
  };

  const richPayload = {
    report_date: todayKey(),
    location_name: settings.location_name,
    temperature: weather.temperature,
    humidity: weather.humidity,
    wind_speed: weather.windSpeed,
    rain_probability: weather.rainProbability,
    score: analysis.score,
    score_reason: analysis.reason,
    raw_weather: weather.raw,
    created_by: userId,
  };

  const { data: report, error } = await supabase.from('weather_reports').insert(richPayload).select('*').single();
  if (error) {
    const canRetryCompact =
      error.message.includes('location_name') ||
      error.message.includes('score_reason') ||
      error.message.includes('raw_weather') ||
      error.message.includes('created_by') ||
      error.message.includes('schema cache');

    if (!canRetryCompact) throw error;

    const { data: fallbackReport, error: fallbackError } = await supabase
      .from('weather_reports')
      .insert(compactPayload)
      .select('*')
      .single();

    if (fallbackError) throw fallbackError;
    const mappedFallbackReport = mapWeatherReport(fallbackReport);
    notifyUsers(mappedFallbackReport).catch((notificationError) => {
      console.warn('Weather report generated, but notifications were not created.', notificationError);
    });
    return mappedFallbackReport;
  }

  const mappedReport = mapWeatherReport(report);
  notifyUsers(mappedReport).catch((notificationError) => {
    console.warn('Weather report generated, but notifications were not created.', notificationError);
  });
  return mappedReport;
}

async function notifyUsers(report: WeatherReport) {
  const message = `Today's weather is ${report.score.toUpperCase()} for badminton. Will you join?`;
  const { data: profiles, error: profilesError } = await supabase.from('profiles').select('id');
  if (profilesError) {
    const { error } = await supabase.from('notifications').insert({
      title: 'Badminton weather update',
      message,
    });
    if (error) throw profilesError;
    return;
  }

  const rows = (profiles ?? []).map((profile) => ({
    user_id: profile.id,
    weather_report_id: report.id,
    title: 'Badminton weather update',
    message,
  }));

  if (rows.length > 0) {
    const { error: fallbackError } = await supabase.from('notifications').upsert(rows, { onConflict: 'user_id,weather_report_id' });
    if (!fallbackError) return;
  }

  const { error } = await supabase.from('notifications').insert({
    title: 'Badminton weather update',
    message,
  });
  if (error) throw error;
}

export async function getVotesForDate(date: string): Promise<DailyVote[]> {
  const { data, error } = await supabase
    .from('daily_votes')
    .select('*')
    .eq('vote_date', date)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return hydrateVotes(data ?? [], date);
}

export async function submitVote(report: WeatherReport, userId: string, response: VoteResponse): Promise<void> {
  const { data: existing, error: selectError } = await supabase
    .from('daily_votes')
    .select('id')
    .eq('vote_date', report.report_date)
    .eq('user_id', userId)
    .maybeSingle();

  if (selectError) throw selectError;

  if (existing?.id) {
    const { error } = await supabase.from('daily_votes').update({ response }).eq('id', existing.id);
    if (error) throw error;
    return;
  }

  const { error } = await supabase.from('daily_votes').insert({
    vote_date: report.report_date,
    user_id: userId,
    response,
  });

  if (error) throw error;
}

export async function getHistory(): Promise<Array<WeatherReport & { votes: DailyVote[] }>> {
  const { data: reports, error } = await supabase
    .from('weather_reports')
    .select('*')
    .order('report_date', { ascending: false })
    .limit(30);

  if (error) throw error;

  const enriched = await Promise.all(
    (reports ?? []).map(async (report) => ({
      ...report,
      ...mapWeatherReport(report),
      votes: await getVotesForDate(report.report_date),
    })),
  );

  return enriched;
}

export async function getNotifications(userId: string): Promise<Notification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map(mapNotification);
}

export async function markNotificationsRead(userId: string): Promise<void> {
  const { error: schemaError } = await supabase.from('notifications').select('is_read').limit(1);
  if (schemaError) return;
  const { error } = await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId).eq('is_read', false);
  if (error) throw error;
}

export async function getProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapProfile);
}

export async function updateSettings(settings: Settings): Promise<Settings> {
  const settingsId = settings.id;
  const alternateSettingsId = typeof settingsId === 'boolean' ? (settingsId ? 1 : 0) : settingsId === 1 ? true : settingsId;
  const compactSettings = {
    min_temp: settings.very_good_min_temp,
    max_temp: settings.very_good_max_temp,
    max_humidity: settings.very_good_max_humidity,
    max_wind: settings.very_good_max_wind,
    max_rain: settings.very_good_max_rain,
  };
  const fullSettings = {
    ...compactSettings,
    very_good_min_temp: settings.very_good_min_temp,
    very_good_max_temp: settings.very_good_max_temp,
    very_good_max_humidity: settings.very_good_max_humidity,
    very_good_max_rain: settings.very_good_max_rain,
    very_good_max_wind: settings.very_good_max_wind,
    good_temp_margin: settings.good_temp_margin,
    good_max_humidity: settings.good_max_humidity,
    good_max_rain: settings.good_max_rain,
    good_max_wind: settings.good_max_wind,
    average_max_rain: settings.average_max_rain,
    average_max_wind: settings.average_max_wind,
    location_name: settings.location_name,
    latitude: settings.latitude,
    longitude: settings.longitude,
  };

  const { data, error } = await supabase.from('settings').update(fullSettings).eq('id', settingsId).select('*').maybeSingle();
  if (!error && data) return mapSettings(data);

  if (!error && !data && alternateSettingsId !== settingsId) {
    const { data: alternateData, error: alternateError } = await supabase
      .from('settings')
      .update(fullSettings)
      .eq('id', alternateSettingsId)
      .select('*')
      .maybeSingle();

    if (!alternateError && alternateData) return mapSettings(alternateData);
  }

  const canRetryCompact =
    error?.message.includes('schema cache') ||
    error?.message.includes('column') ||
    error?.message.includes('invalid input syntax') ||
    error?.code === 'PGRST204';

  if (error && !canRetryCompact) throw error;

  if (canRetryCompact) {
    const { data: compactData, error: compactError } = await supabase
      .from('settings')
      .update(compactSettings)
      .eq('id', settingsId)
      .select('*')
      .maybeSingle();

    if (!compactError && compactData) return mapSettings(compactData);
  }

  if (error?.code === '42501' || error?.message.toLowerCase().includes('row-level security')) {
    throw new Error('Supabase blocked settings update with RLS. Mark your profile as admin or run supabase/migrations/004_fix_settings_admin_rls.sql.');
  }

  if (!error && !data) {
    throw new Error('No settings row was updated. Run supabase/migrations/004_fix_settings_admin_rls.sql to create the singleton settings row and admin policies.');
  }

  const { data: inserted, error: insertError } = await supabase.from('settings').insert(fullSettings).select('*').single();

  if (!insertError) return mapSettings(inserted);

  const { data: compactInserted, error: compactInsertError } = await supabase.from('settings').insert(compactSettings).select('*').single();

  if (compactInsertError) throw compactInsertError;
  return mapSettings(compactInserted);
}

function mapSettings(row: DbRow | null): Settings {
  const defaults = defaultSettings();
  if (!row) return defaults;

  return {
    ...defaults,
    id: row.id ?? defaults.id,
    very_good_min_temp: Number(row.very_good_min_temp ?? row.min_temp ?? defaults.very_good_min_temp),
    very_good_max_temp: Number(row.very_good_max_temp ?? row.max_temp ?? defaults.very_good_max_temp),
    very_good_max_humidity: Number(row.very_good_max_humidity ?? row.max_humidity ?? defaults.very_good_max_humidity),
    very_good_max_rain: Number(row.very_good_max_rain ?? row.max_rain ?? defaults.very_good_max_rain),
    very_good_max_wind: Number(row.very_good_max_wind ?? row.max_wind ?? defaults.very_good_max_wind),
    good_max_humidity: Number(row.good_max_humidity ?? row.max_humidity ?? defaults.good_max_humidity),
    good_max_rain: Number(row.good_max_rain ?? row.max_rain ?? defaults.good_max_rain),
    good_max_wind: Number(row.good_max_wind ?? row.max_wind ?? defaults.good_max_wind),
    average_max_rain: Number(row.average_max_rain ?? row.max_rain ?? defaults.average_max_rain),
    average_max_wind: Number(row.average_max_wind ?? row.max_wind ?? defaults.average_max_wind),
    location_name: row.location_name ?? defaults.location_name,
    latitude: Number(row.latitude ?? defaults.latitude),
    longitude: Number(row.longitude ?? defaults.longitude),
    updated_at: row.updated_at ?? defaults.updated_at,
  };
}

function mapWeatherReport(row: DbRow): WeatherReport {
  const score = (row.score ?? row.weather_score ?? 'Average') as WeatherReport['score'];
  return {
    id: String(row.id),
    report_date: row.report_date,
    location_name: row.location_name ?? import.meta.env.VITE_DEFAULT_LOCATION_NAME ?? 'College Court',
    temperature: Number(row.temperature ?? 0),
    humidity: Number(row.humidity ?? 0),
    wind_speed: Number(row.wind_speed ?? 0),
    rain_probability: Number(row.rain_probability ?? 0),
    score,
    score_reason: row.score_reason ?? 'Scored from temperature, humidity, rain probability, and wind speed.',
    raw_weather: row.raw_weather ?? {},
    created_by: row.created_by,
    created_at: row.created_at,
  };
}

async function hydrateVotes(rows: DbRow[], date: string): Promise<DailyVote[]> {
  const userIds = [...new Set(rows.map((row) => row.user_id).filter(Boolean))];
  const profileMap = new Map<string, Profile>();

  if (userIds.length > 0) {
    const { data } = await supabase.from('profiles').select('*').in('id', userIds);
    (data ?? []).map(mapProfile).forEach((profile) => profileMap.set(profile.id, profile));
  }

  return rows.map((row) => ({
    id: String(row.id),
    report_date: row.report_date ?? row.vote_date ?? date,
    user_id: row.user_id,
    weather_report_id: row.weather_report_id,
    response: row.response,
    created_at: row.created_at,
    updated_at: row.updated_at ?? row.created_at,
    profiles: profileMap.get(row.user_id) ?? null,
  }));
}

function mapProfile(row: DbRow): Profile {
  return {
    id: row.id,
    name: row.name ?? row.full_name ?? '',
    full_name: row.full_name ?? row.name ?? '',
    email: row.email ?? '',
    avatar_url: row.avatar_url ?? null,
    is_admin: Boolean(row.is_admin),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapNotification(row: DbRow): Notification {
  return {
    id: String(row.id),
    user_id: row.user_id,
    weather_report_id: row.weather_report_id,
    title: row.title,
    message: row.message,
    is_read: row.is_read ?? false,
    created_at: row.created_at,
  };
}
