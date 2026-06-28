import type { WeatherSnapshot } from '../types';

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
  };
  daily?: {
    precipitation_probability_max?: number[];
  };
}

export async function fetchOpenMeteoWeather(latitude: number, longitude: number): Promise<WeatherSnapshot> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,relative_humidity_2m,wind_speed_10m',
    daily: 'precipitation_probability_max',
    forecast_days: '1',
    timezone: 'auto',
  });

  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error('Open-Meteo rate limit reached. Please wait a few minutes and refresh once.');
    }

    throw new Error(`Unable to fetch weather from Open-Meteo. Status ${response.status}.`);
  }

  const data = (await response.json()) as OpenMeteoResponse;
  const current = data.current;
  const rainProbability = data.daily?.precipitation_probability_max?.[0] ?? 0;

  if (
    typeof current?.temperature_2m !== 'number' ||
    typeof current.relative_humidity_2m !== 'number' ||
    typeof current.wind_speed_10m !== 'number'
  ) {
    throw new Error('Open-Meteo returned an incomplete weather response.');
  }

  return {
    temperature: current.temperature_2m,
    humidity: current.relative_humidity_2m,
    windSpeed: current.wind_speed_10m,
    rainProbability,
    raw: data,
  };
}
