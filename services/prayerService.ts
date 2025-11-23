import { PrayerResponse, Coordinates, LocationSearchResult } from '../types';

export const getPrayerTimes = async (coords: Coordinates): Promise<PrayerResponse | null> => {
  try {
    const date = new Date();
    const dateString = `${date.getDate()}-${date.getMonth() + 1}-${date.getFullYear()}`;
    
    // Method 4 is Umm Al-Qura University, Makkah (common standard)
    const url = `https://api.aladhan.com/v1/timings/${dateString}?latitude=${coords.latitude}&longitude=${coords.longitude}&method=4`;
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    const data: PrayerResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Error fetching prayer times:", error);
    return null;
  }
};

export const calculateQiblaHeading = (latitude: number, longitude: number): number => {
  const KAABA_LAT = 21.422487;
  const KAABA_LONG = 39.826206;

  const phiK = KAABA_LAT * Math.PI / 180.0;
  const lambdaK = KAABA_LONG * Math.PI / 180.0;
  const phi = latitude * Math.PI / 180.0;
  const lambda = longitude * Math.PI / 180.0;

  const psi = 180.0 / Math.PI * Math.atan2(
    Math.sin(lambdaK - lambda),
    Math.cos(phi) * Math.tan(phiK) - Math.sin(phi) * Math.cos(lambdaK - lambda)
  );

  return Math.round(psi);
};

export const searchCity = async (query: string): Promise<LocationSearchResult[]> => {
  if (!query || query.length < 3) return [];
  
  try {
    // Using OpenStreetMap Nominatim API for geocoding
    // It is free and does not require an API key for low usage
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&accept-language=ar&limit=5`;
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Search failed');
    }
    
    return await response.json();
  } catch (error) {
    console.error("Error searching city:", error);
    return [];
  }
};