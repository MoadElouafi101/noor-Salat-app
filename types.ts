export interface Timings {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Sunset: string;
  Maghrib: string;
  Isha: string;
  Imsak: string;
  Midnight: string;
  Firstthird: string;
  Lastthird: string;
}

export interface DateInfo {
  readable: string;
  hijri: {
    date: string;
    month: {
      en: string;
      ar: string;
    };
    weekday: {
      en: string;
      ar: string;
    };
    year: string;
  };
}

export interface PrayerData {
  timings: Timings;
  date: DateInfo;
  meta: {
    latitude: number;
    longitude: number;
    timezone: string;
  };
}

export interface PrayerResponse {
  code: number;
  status: string;
  data: PrayerData;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface AdhkarItem {
  id: number;
  text: string;
  count: number;
  target: number;
  category: string;
}

export enum Tab {
  PRAYERS = 'PRAYERS',
  QIBLA = 'QIBLA',
  ADHKAR = 'ADHKAR',
  AI_DUA = 'AI_DUA'
}

export interface NotificationSettings {
  [key: string]: {
    enabled: boolean;
    sound: 'default' | 'adhan';
  }
}

export interface LocationSearchResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export interface Muezzin {
  id: string;
  name: string;
  url: string;
}