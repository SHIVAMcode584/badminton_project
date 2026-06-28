import type { Settings, WeatherScore, WeatherSnapshot } from '../types';

export interface WeatherAnalysis {
  score: WeatherScore;
  reason: string;
}

export function analyzeWeather(weather: WeatherSnapshot, settings: Settings): WeatherAnalysis {
  const tempIdeal =
    weather.temperature >= settings.very_good_min_temp &&
    weather.temperature <= settings.very_good_max_temp;
  const tempGood =
    weather.temperature >= settings.very_good_min_temp - settings.good_temp_margin &&
    weather.temperature <= settings.very_good_max_temp + settings.good_temp_margin;

  if (
    tempIdeal &&
    weather.humidity < settings.very_good_max_humidity &&
    weather.rainProbability < settings.very_good_max_rain &&
    weather.windSpeed < settings.very_good_max_wind
  ) {
    return { score: 'Very Good', reason: 'Ideal temperature, light wind, low humidity, and little rain risk.' };
  }

  if (
    tempGood &&
    weather.humidity < settings.good_max_humidity &&
    weather.rainProbability < settings.good_max_rain &&
    weather.windSpeed < settings.good_max_wind
  ) {
    return { score: 'Good', reason: 'Comfortable enough for outdoor play with only minor weather tradeoffs.' };
  }

  if (weather.rainProbability <= settings.average_max_rain && weather.windSpeed <= settings.average_max_wind) {
    return { score: 'Average', reason: 'Playable, but humidity, rain chance, or wind may affect rallies.' };
  }

  return { score: 'Poor', reason: 'Outdoor badminton is not recommended because rain or wind risk is high.' };
}

export const scoreStyles: Record<WeatherScore, { bg: string; text: string; ring: string; accent: string }> = {
  'Very Good': {
    bg: 'bg-emerald-500',
    text: 'text-emerald-100',
    ring: 'ring-emerald-300/35',
    accent: 'bg-emerald-400/15',
  },
  Good: {
    bg: 'bg-sky-400',
    text: 'text-sky-100',
    ring: 'ring-sky-300/35',
    accent: 'bg-sky-400/15',
  },
  Average: {
    bg: 'bg-yellow-400',
    text: 'text-yellow-100',
    ring: 'ring-yellow-300/35',
    accent: 'bg-yellow-300/15',
  },
  Poor: {
    bg: 'bg-red-500',
    text: 'text-red-100',
    ring: 'ring-red-300/35',
    accent: 'bg-red-400/15',
  },
};
