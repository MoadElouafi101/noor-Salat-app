import React, { useEffect, useState, useRef } from 'react';
import { BottomNav } from './components/BottomNav';
import { PrayerTimesView } from './components/PrayerTimesView';
import { QiblaView } from './components/QiblaView';
import { AdhkarView } from './components/AdhkarView';
import { AiDuaView } from './components/AiDuaView';
import { Onboarding } from './components/Onboarding'; // Import Onboarding
import { Tab, Coordinates, PrayerResponse, NotificationSettings, Muezzin } from './types';
import { getPrayerTimes } from './services/prayerService';
import { triggerHaptic } from './utils';

// Default coordinates (Mecca) as fallback
const DEFAULT_COORDS: Coordinates = {
  latitude: 21.4225,
  longitude: 39.8262
};

// RESTRICTED TO 2 RELIABLE SOURCES ONLY as per user request
const MUEZZINS: Muezzin[] = [
  { id: 'alafasy', name: 'مشاري العفاسي', url: 'https://media.aladhan.com/audio/adhans/ar.alafasy.mp3' },
  { id: 'makkah', name: 'مكة المكرمة (علي الملا)', url: 'https://media.aladhan.com/audio/adhans/ar.makkah.mp3' },
];

function App() {
  const [activeTab, setActiveTab] = useState<Tab>(Tab.PRAYERS);
  const [showOnboarding, setShowOnboarding] = useState(false);
  
  // Location State
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [city, setCity] = useState<string>("");
  const [isManualLocation, setIsManualLocation] = useState<boolean>(false);

  const [prayerData, setPrayerData] = useState<PrayerResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  
  // Notification Settings State
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>(() => {
    const saved = localStorage.getItem('prayer_notifications');
    return saved ? JSON.parse(saved) : {};
  });

  // Muezzin State
  const [selectedMuezzinId, setSelectedMuezzinId] = useState<string>(() => {
    const saved = localStorage.getItem('selected_muezzin');
    // Check if saved muezzin still exists in our list (Validation)
    if (saved && MUEZZINS.some(m => m.id === saved)) {
      return saved;
    }
    // Default to first reliable one if saved ID is invalid or list changed
    return MUEZZINS[0].id;
  });

  // Track last triggered prayer to prevent duplicate alerts in same minute
  const lastTriggeredRef = useRef<string>("");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Save settings on change
  const handleUpdateSettings = (settings: NotificationSettings) => {
    setNotificationSettings(settings);
    localStorage.setItem('prayer_notifications', JSON.stringify(settings));
    
    // Request permission if enabling for the first time
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }
  };

  const handleSelectMuezzin = (id: string) => {
    setSelectedMuezzinId(id);
    localStorage.setItem('selected_muezzin', id);
  };

  // Handle manual location selection
  const handleLocationSelect = (newCoords: Coordinates, cityName: string) => {
    setCoords(newCoords);
    setCity(cityName);
    setIsManualLocation(true);
    // Persist
    localStorage.setItem('saved_location', JSON.stringify({ coords: newCoords, city: cityName }));
  };

  // Reset to GPS location
  const handleResetLocation = () => {
    setIsManualLocation(false);
    localStorage.removeItem('saved_location');
    setLoading(true);
    setCity("جاري تحديد الموقع...");

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const newCoords = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          };
          setCoords(newCoords);
          setCity("موقعك الحالي");
          setLoading(false);
        },
        (error) => {
          console.warn("Geolocation error:", error);
          // If error, maybe fallback to default if no coords exist
          if (!coords) {
            setCoords(DEFAULT_COORDS);
            setCity("مكة المكرمة (افتراضي)");
          } else {
            // Revert to previous city if GPS fails but we have data
            setCity(city || "غير معروف");
          }
          setLoading(false);
        }
      );
    } else {
      setLoading(false);
      alert("الموقع الجغرافي غير مدعوم في هذا المتصفح.");
    }
  };

  useEffect(() => {
    // Check for Onboarding
    const hasSeenOnboarding = localStorage.getItem('has_seen_onboarding');
    if (!hasSeenOnboarding) {
      setShowOnboarding(true);
    }

    // Check for saved manual location first
    const savedLocation = localStorage.getItem('saved_location');
    if (savedLocation) {
      const parsed = JSON.parse(savedLocation);
      setCoords(parsed.coords);
      setCity(parsed.city);
      setIsManualLocation(true);
    } else {
      // Fallback to Geolocation
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            if (!isManualLocation) { // Only update if user hasn't manually set it
              const newCoords = {
                latitude: position.coords.latitude,
                longitude: position.coords.longitude
              };
              setCoords(newCoords);
              setCity("موقعك الحالي"); 
            }
          },
          (error) => {
            console.warn("Geolocation error:", error);
            if (!coords) {
               setCoords(DEFAULT_COORDS);
               setCity("مكة المكرمة (افتراضي)");
            }
          }
        );
      } else if (!coords) {
        setCoords(DEFAULT_COORDS);
        setCity("مكة المكرمة (افتراضي)");
      }
    }
  }, []); 

  const handleCompleteOnboarding = () => {
    localStorage.setItem('has_seen_onboarding', 'true');
    setShowOnboarding(false);
    triggerHaptic(20);
  };

  useEffect(() => {
    // Fetch Data when coords change
    if (coords) {
      setLoading(true);
      getPrayerTimes(coords).then(data => {
        setPrayerData(data);
        setLoading(false);
      });
    }
  }, [coords]);

  // Check Prayer Times Logic
  useEffect(() => {
    if (!prayerData) return;

    const checkTime = () => {
      const now = new Date();
      const currentHours = now.getHours();
      const currentMinutes = now.getMinutes();
      const currentTimeStr = `${currentHours}:${currentMinutes < 10 ? '0' + currentMinutes : currentMinutes}`;

      const timings = prayerData.data.timings as any;
      
      // Check each prayer
      Object.keys(timings).forEach(key => {
        const prayerTime = timings[key]; // Format "HH:MM (BST)"
        if (!prayerTime) return;
        
        const [timePart] = prayerTime.split(' '); // Get "HH:MM"
        
        // If times match and we haven't triggered for this specific prayer/time combination yet
        if (timePart === currentTimeStr && lastTriggeredRef.current !== `${key}-${currentTimeStr}`) {
          const setting = notificationSettings[key];
          
          if (setting && setting.enabled) {
            triggerNotification(key, setting.sound);
            lastTriggeredRef.current = `${key}-${currentTimeStr}`;
          }
        }
      });
    };

    const interval = setInterval(checkTime, 5000); // Check every 5 seconds for better precision
    return () => clearInterval(interval);
  }, [prayerData, notificationSettings, selectedMuezzinId]); // Add selectedMuezzinId dependency to ensure closure has latest ID

  const triggerNotification = (prayerName: string, soundType: 'default' | 'adhan') => {
    const title = "حان وقت الصلاة";
    const body = `حان الآن موعد صلاة ${prayerName}`;
    
    triggerHaptic([100, 50, 100]); // Vibration alert

    // 1. Audio Playback (Prioritize start to avoid browser autoplay blocks if possible)
    if (soundType === 'adhan') {
       if (audioRef.current) {
         audioRef.current.pause();
         audioRef.current.currentTime = 0;
         audioRef.current = null;
       }
       
       // Get the URL for the selected muezzin safely
       const muezzin = MUEZZINS.find(m => m.id === selectedMuezzinId) || MUEZZINS[0];
       
       if (muezzin && muezzin.url) {
         console.log(`Playing Adhan for ${prayerName}: ${muezzin.name}`);
         const audio = new Audio(muezzin.url);
         audioRef.current = audio;
         
         const playPromise = audio.play();
         if (playPromise !== undefined) {
            playPromise.catch(e => {
                console.warn("Audio play blocked by browser policy (Autoplay):", e);
                // If autoplay fails (common on mobile web without interaction), 
                // fallback to notification beep so user at least hears something.
                playSystemBeep();
            });
         }
       }
    } else {
      // Simple Beep
      playSystemBeep();
    }

    // 2. System Notification
    if (Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body,
          icon: '/icon.png',
          requireInteraction: true,
          silent: soundType === 'adhan' // If playing Adhan, make notification silent so sounds don't clash
        });
      } catch (e) {
        console.error("Notification error:", e);
      }
    }
  };

  const playSystemBeep = () => {
    // Simple oscillator beep using Web Audio API
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 1);
      osc.stop(ctx.currentTime + 1);
    } catch (e) {
      console.error("Beep failed", e);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900 select-none">
      <main className="max-w-md mx-auto min-h-screen bg-white shadow-2xl relative overflow-hidden">
        
        {/* Top Status Bar Area Filler (for mobile look) */}
        <div className="h-4 bg-white w-full"></div>

        {/* Content Area */}
        <div className="p-4 pb-24 min-h-[calc(100vh-80px)] overflow-y-auto custom-scrollbar">
          {activeTab === Tab.PRAYERS && (
            <PrayerTimesView 
              data={prayerData} 
              loading={loading} 
              city={city} 
              settings={notificationSettings}
              muezzins={MUEZZINS}
              selectedMuezzinId={selectedMuezzinId}
              onUpdateSettings={handleUpdateSettings}
              onLocationSelect={handleLocationSelect}
              onResetLocation={handleResetLocation}
              onSelectMuezzin={handleSelectMuezzin}
            />
          )}
          {activeTab === Tab.QIBLA && (
            <QiblaView coords={coords} />
          )}
          {activeTab === Tab.ADHKAR && (
            <AdhkarView />
          )}
          {activeTab === Tab.AI_DUA && (
            <AiDuaView />
          )}
        </div>

        {/* Navigation */}
        <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />

        {/* Onboarding Overlay */}
        {showOnboarding && <Onboarding onComplete={handleCompleteOnboarding} />}

      </main>

      {/* Global Styles for animations */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.4s ease-out forwards;
        }
      `}</style>
    </div>
  );
}

export default App;