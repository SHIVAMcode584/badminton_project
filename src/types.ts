export type WeatherScore = 'Very Good' | 'Good' | 'Average' | 'Poor';
export type VoteResponse = 'Yes' | 'Maybe' | 'No';

export interface Profile {
  id: string;
  full_name?: string;
  name?: string;
  email: string;
  avatar_url?: string | null;
  is_admin?: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Settings {
  id: boolean | number;
  very_good_min_temp: number;
  very_good_max_temp: number;
  very_good_max_humidity: number;
  very_good_max_rain: number;
  very_good_max_wind: number;
  good_temp_margin: number;
  good_max_humidity: number;
  good_max_rain: number;
  good_max_wind: number;
  average_max_rain: number;
  average_max_wind: number;
  location_name: string;
  latitude: number;
  longitude: number;
  updated_at: string;
}

export interface WeatherReport {
  id: string;
  report_date: string;
  location_name: string;
  temperature: number;
  humidity: number;
  wind_speed: number;
  rain_probability: number;
  score: WeatherScore;
  score_reason: string;
  raw_weather: unknown;
  created_by?: string | null;
  created_at: string;
}

export interface DailyVote {
  id: string;
  report_date: string;
  user_id: string;
  weather_report_id?: string | null;
  response: VoteResponse;
  created_at: string;
  updated_at?: string;
  profiles?: Pick<Profile, 'full_name' | 'name' | 'email' | 'avatar_url'> | null;
}

export interface Notification {
  id: string;
  user_id?: string;
  weather_report_id?: string | null;
  title: string;
  message: string;
  is_read?: boolean;
  created_at: string;
}

export interface WeatherSnapshot {
  temperature: number;
  humidity: number;
  windSpeed: number;
  rainProbability: number;
  raw: unknown;
}
