import React, { useEffect, useState, useRef } from 'react';
import { PrayerResponse, NotificationSettings, Coordinates, LocationSearchResult, Muezzin } from '../types';
import { MapPin, Moon, Sun, CloudSun, Sunset, Sunrise, Settings, X, Volume2, Bell, BellOff, Search, Loader2, Navigation, Play, Square, Check } from 'lucide-react';
import { searchCity } from '../services/prayerService';
import { triggerHaptic } from '../utils';

interface PrayerTimesViewProps {
  data: PrayerResponse | null;
  loading: boolean;
  city?: string;
  settings: NotificationSettings;
  muezzins: Muezzin[];
  selectedMuezzinId: string;
  onUpdateSettings: (settings: NotificationSettings) => void;
  onLocationSelect: (coords: Coordinates, cityName: string) => void;
  onResetLocation: () => void;
  onSelectMuezzin: (id: string) => void;
}

const PRAYER_NAMES: { [key: string]: string } = {
  Fajr: 'الفجر',
  Sunrise: 'الشروق',
  Dhuhr: 'الظهر',
  Asr: 'العصر',
  Maghrib: 'المغرب',
  Isha: 'العشاء',
};

interface PrayerRowProps {
  id: string;
  name: string; 
  time: string; 
  isNext?: boolean;
  notificationEnabled: boolean;
}

const PrayerRow: React.FC<PrayerRowProps> = ({ 
  id, 
  name, 
  time, 
  isNext, 
  notificationEnabled 
}) => {
  // Convert 24h time to 12h Arabic
  const formatTime = (timeStr: string) => {
    if (!timeStr) return "--:--";
    const [hours, minutes] = timeStr.split(' ')[0].split(':');
    let h = parseInt(hours);
    const ampm = h >= 12 ? 'م' : 'ص';
    h = h % 12;
    h = h ? h : 12;
    return `${h}:${minutes} ${ampm}`;
  };

  // Icon selection based on prayer name (basic mapping)
  const getIcon = () => {
    if (name === 'الفجر') return <CloudSun className="w-5 h-5" />;
    if (name === 'الشروق') return <Sunrise className="w-5 h-5 text-amber-500" />;
    if (name === 'الظهر') return <Sun className="w-5 h-5 text-amber-500" />;
    if (name === 'العصر') return <Sun className="w-5 h-5 text-orange-400" />;
    if (name === 'المغرب') return <Sunset className="w-5 h-5 text-orange-600" />;
    return <Moon className="w-5 h-5 text-indigo-400" />;
  };

  return (
    <div className={`flex items-center justify-between p-4 rounded-2xl mb-3 transition-all duration-300 ${
      isNext 
        ? 'bg-gradient-to-l from-emerald-600 to-emerald-500 text-white shadow-lg scale-[1.02]' 
        : 'bg-white text-gray-700 hover:bg-emerald-50 border border-gray-100'
    }`}>
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-full ${isNext ? 'bg-white/20' : 'bg-emerald-50'}`}>
           {getIcon()}
        </div>
        <div>
          <span className="font-bold text-lg block">{name}</span>
          {notificationEnabled && (
            <span className={`text-[10px] flex items-center gap-1 ${isNext ? 'text-emerald-100' : 'text-emerald-600'}`}>
              <Bell className="w-3 h-3" />
              تنبيه مفعل
            </span>
          )}
        </div>
      </div>
      <span className="font-mono text-xl font-semibold tracking-wider" dir="ltr">
        {formatTime(time)}
      </span>
    </div>
  );
};

export const PrayerTimesView: React.FC<PrayerTimesViewProps> = ({ 
  data, 
  loading, 
  city, 
  settings, 
  muezzins,
  selectedMuezzinId,
  onUpdateSettings, 
  onLocationSelect, 
  onResetLocation,
  onSelectMuezzin
}) => {
  const [nextPrayer, setNextPrayer] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<string>("");
  const [showSettings, setShowSettings] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  
  // Search State
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<LocationSearchResult[]>([]);

  // Audio Preview State
  const [playingMuezzinId, setPlayingMuezzinId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  // Close audio when modal closes
  useEffect(() => {
    if (!showSettings && audioRef.current) {
      audioRef.current.pause();
      setPlayingMuezzinId(null);
    }
  }, [showSettings]);

  useEffect(() => {
    if (!data) return;

    const timings = data.data.timings as any;
    // Include Sunrise in the timeline logic so it highlights correctly
    const events = [
      { name: 'Fajr', time: timings.Fajr },
      { name: 'Sunrise', time: timings.Sunrise },
      { name: 'Dhuhr', time: timings.Dhuhr },
      { name: 'Asr', time: timings.Asr },
      { name: 'Maghrib', time: timings.Maghrib },
      { name: 'Isha', time: timings.Isha },
    ];

    const updateTimer = () => {
        const now = new Date();
        let nextEventObj: Date | null = null;
        let nextEventName = '';

        // 1. Check today's remaining events
        for (const ev of events) {
            const [h, m] = ev.time.split(' ')[0].split(':').map(Number);
            const evDate = new Date();
            evDate.setHours(h, m, 0, 0);

            if (evDate > now) {
                nextEventObj = evDate;
                nextEventName = ev.name;
                break;
            }
        }

        // 2. If no event left today, target Fajr tomorrow
        if (!nextEventObj) {
            const [h, m] = timings.Fajr.split(' ')[0].split(':').map(Number);
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            tomorrow.setHours(h, m, 0, 0);
            
            nextEventObj = tomorrow;
            nextEventName = 'Fajr';
        }

        setNextPrayer(nextEventName);

        // 3. Calculate difference
        const diff = nextEventObj.getTime() - now.getTime();
        
        if (diff > 0) {
            const hours = Math.floor(diff / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);
            setTimeLeft(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
        } else {
            setTimeLeft("00:00:00");
        }
    };

    updateTimer(); // Run immediately to avoid initial delay
    const timer = setInterval(updateTimer, 1000);

    return () => clearInterval(timer);
  }, [data]);

  const toggleNotification = (key: string) => {
    triggerHaptic(10);
    const current = settings[key] || { enabled: false, sound: 'default' };
    onUpdateSettings({
      ...settings,
      [key]: { ...current, enabled: !current.enabled }
    });
  };

  const changeSound = (key: string, sound: 'default' | 'adhan') => {
    triggerHaptic(10);
    const current = settings[key] || { enabled: false, sound: 'default' };
    onUpdateSettings({
      ...settings,
      [key]: { ...current, sound }
    });
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim().length < 3) return;
    
    triggerHaptic(10);
    setIsSearching(true);
    const results = await searchCity(searchQuery);
    setSearchResults(results);
    setIsSearching(false);
  };

  const selectLocation = (result: LocationSearchResult) => {
    triggerHaptic(20);
    onLocationSelect(
      { latitude: parseFloat(result.lat), longitude: parseFloat(result.lon) },
      result.display_name.split(',')[0] // simplified name
    );
    setShowSearch(false);
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleResetLocation = () => {
    triggerHaptic(10);
    onResetLocation();
    setShowSearch(false);
  };

  const handlePlayPreview = (muezzin: Muezzin) => {
    triggerHaptic(10);

    // 1. Stop currently playing
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

    // 2. If toggling off
    if (playingMuezzinId === muezzin.id) {
      setPlayingMuezzinId(null);
      return;
    }

    // 3. Play new
    const audio = new Audio(muezzin.url);
    audioRef.current = audio;
    
    // Catch play promise to avoid "The fetching process was aborted" errors
    // when switching quickly
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          // Play started successfully
        })
        .catch(error => {
          console.warn("Playback prevented or aborted:", error);
          if (playingMuezzinId === muezzin.id) {
             setPlayingMuezzinId(null);
          }
        });
    }

    setPlayingMuezzinId(muezzin.id);
      
    audio.onended = () => {
      setPlayingMuezzinId(null);
    };
    
    audio.onerror = (e) => {
      if (typeof e === 'string') {
        console.error(`Audio Error: ${e}`);
        setPlayingMuezzinId(null);
        return;
      }
      const target = e.currentTarget as HTMLAudioElement;
      if (target && target.error) {
        const errorCode = target.error.code;
        const errorMsg = target.error.message;
        console.error(`Audio Error Code: ${errorCode}, Message: ${errorMsg}, URL: ${target.src}`);
      } else {
        console.error('Audio error occurred (unknown details)', e);
      }
      setPlayingMuezzinId(null);
    };
  };

  const handleSelectMuezzin = (id: string) => {
    triggerHaptic(10);
    onSelectMuezzin(id);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-emerald-600">
        <div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mb-4"></div>
        <p className="animate-pulse">جاري تحديد الموقع وحساب الأوقات...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-red-500 px-6 text-center">
        <p>تعذر الحصول على بيانات الصلاة.</p>
        <button 
          onClick={() => setShowSearch(true)}
          className="mt-4 px-6 py-2 bg-emerald-600 text-white rounded-full text-sm font-medium shadow-lg hover:bg-emerald-700 transition-colors"
        >
          بحث يدوي عن المدينة
        </button>
      </div>
    );
  }

  const { timings, date } = data.data;

  return (
    <div className="pb-24 animate-fade-in relative">
      {/* Header Card */}
      <div className="relative overflow-hidden rounded-3xl bg-emerald-900 text-white p-6 mb-6 shadow-xl">
        {/* Background Decor */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-amber-400/10 rounded-full translate-y-1/3 -translate-x-1/3 blur-xl"></div>

        <div className="relative z-10">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-sm text-emerald-200 mb-1 font-medium">{date.hijri.weekday.ar}</h2>
              <h1 className="text-2xl font-bold">{date.hijri.date} {date.hijri.month.ar}</h1>
            </div>
            <div className="flex items-center gap-2">
              <button 
                 onClick={() => { triggerHaptic(10); setShowSearch(true); }}
                 className="bg-white/10 backdrop-blur-md p-2 rounded-xl border border-white/10 flex items-center gap-2 hover:bg-white/20 transition-colors active:scale-95"
              >
                <MapPin className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-medium max-w-[100px] truncate">{city || "موقعك الحالي"}</span>
              </button>
              <button 
                onClick={() => { triggerHaptic(10); setShowSettings(true); }}
                className="bg-white/10 backdrop-blur-md p-2 rounded-xl border border-white/10 hover:bg-white/20 transition-colors active:scale-95"
              >
                <Settings className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>

          <div className="text-center mt-6 mb-2">
            <p className="text-emerald-200 text-sm mb-1">
               {nextPrayer === 'Sunrise' ? 'الوقت المتبقي للشروق' : 'الوقت المتبقي للصلاة القادمة'}
            </p>
            <p className="text-4xl font-mono font-bold tracking-widest text-white drop-shadow-lg" dir="ltr">
              {timeLeft}
            </p>
          </div>
        </div>
      </div>

      {/* Prayers List */}
      <div className="space-y-1 px-1">
        {Object.keys(PRAYER_NAMES).map((key) => {
          // Access timings safely
          const timingKey = key as keyof typeof timings;
          const time = timings[timingKey];

          if (!time) return null;

          return (
            <PrayerRow 
              key={key}
              id={key}
              name={PRAYER_NAMES[key]} 
              time={time} 
              isNext={nextPrayer === key}
              notificationEnabled={settings[key]?.enabled || false}
            />
          );
        })}
      </div>

      {/* Search Modal */}
      {showSearch && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-slide-up flex flex-col max-h-[85vh]">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <MapPin className="w-5 h-5 text-emerald-600" />
                تغيير المدينة
              </h3>
              <button onClick={() => setShowSearch(false)} className="p-2 bg-gray-200 rounded-full hover:bg-gray-300 transition-colors">
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            <div className="p-4 pb-2 space-y-3">
               <button 
                onClick={handleResetLocation}
                className="w-full flex items-center justify-center gap-2 bg-emerald-50 text-emerald-700 py-3 rounded-xl font-medium hover:bg-emerald-100 transition-colors border border-emerald-100"
               >
                 <Navigation className="w-4 h-4" />
                 استخدام موقعي الحالي
               </button>

               <div className="flex items-center gap-2 text-gray-400 text-xs">
                  <div className="h-[1px] flex-1 bg-gray-200"></div>
                  <span>أو</span>
                  <div className="h-[1px] flex-1 bg-gray-200"></div>
               </div>

               <form onSubmit={handleSearch} className="relative">
                  <input 
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث عن اسم المدينة..." 
                    className="w-full bg-gray-100 border-none rounded-xl py-3 pr-10 pl-4 text-right focus:ring-2 focus:ring-emerald-500 outline-none"
                    autoFocus
                  />
                  <Search className="w-5 h-5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  <button type="submit" className="hidden">بحث</button>
               </form>
            </div>

            <div className="overflow-y-auto flex-1 p-4 pt-2">
               {isSearching ? (
                 <div className="flex justify-center py-8">
                    <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
                 </div>
               ) : (
                 <div className="space-y-2">
                    {searchResults.map((result) => (
                       <button 
                         key={result.place_id}
                         onClick={() => selectLocation(result)}
                         className="w-full text-right p-3 rounded-xl hover:bg-emerald-50 border border-transparent hover:border-emerald-100 transition-all flex items-start gap-3"
                       >
                          <MapPin className="w-5 h-5 text-emerald-500 mt-0.5 shrink-0" />
                          <span className="text-sm text-gray-700 font-medium leading-relaxed">{result.display_name}</span>
                       </button>
                    ))}
                    {searchResults.length === 0 && searchQuery.length > 3 && !isSearching && (
                       <p className="text-center text-gray-400 py-4 text-sm">لا توجد نتائج. جرب كتابة الاسم بالإنجليزية.</p>
                    )}
                 </div>
               )}
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-slide-up max-h-[85vh] flex flex-col">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Settings className="w-5 h-5 text-emerald-600" />
                الإعدادات
              </h3>
              <button onClick={() => setShowSettings(false)} className="p-2 bg-gray-200 rounded-full hover:bg-gray-300 transition-colors">
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            
            <div className="overflow-y-auto p-4 space-y-6 flex-1">
              
              {/* Muezzin Section */}
              <section>
                <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-emerald-500" />
                  اختيار المؤذن
                </h4>
                <div className="space-y-2">
                  {muezzins.map((m) => {
                     const isSelected = selectedMuezzinId === m.id;
                     const isPlaying = playingMuezzinId === m.id;
                     return (
                       <div 
                        key={m.id} 
                        className={`flex items-center justify-between p-3 rounded-xl border transition-all ${isSelected ? 'border-emerald-500 bg-emerald-50' : 'border-gray-100 bg-white hover:bg-gray-50'}`}
                       >
                         <div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => handleSelectMuezzin(m.id)}>
                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${isSelected ? 'border-emerald-500 bg-emerald-500' : 'border-gray-300'}`}>
                               {isSelected && <Check className="w-3 h-3 text-white" />}
                            </div>
                            <span className={`text-sm font-medium ${isSelected ? 'text-emerald-900' : 'text-gray-700'}`}>{m.name}</span>
                         </div>
                         
                         <button 
                           onClick={() => handlePlayPreview(m)}
                           className="p-2 bg-white rounded-full border border-gray-200 shadow-sm hover:bg-gray-100 text-gray-600 ml-2"
                         >
                            {isPlaying ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                         </button>
                       </div>
                     );
                  })}
                </div>
              </section>

              <hr className="border-gray-100" />

              {/* Notifications Section */}
              <section>
                 <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                  <Bell className="w-4 h-4 text-emerald-500" />
                  تنبيهات الصلوات
                </h4>
                <div className="space-y-3">
                  {Object.keys(PRAYER_NAMES).map((key) => (
                    <div key={key} className="flex items-center justify-between p-3 border border-gray-100 rounded-2xl hover:bg-gray-50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-full ${settings[key]?.enabled ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-400'}`}>
                          {settings[key]?.enabled ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
                        </div>
                        <span className="font-medium text-gray-800">{PRAYER_NAMES[key]}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        {settings[key]?.enabled && (
                          <div className="relative">
                            <select 
                              value={settings[key]?.sound || 'default'}
                              onChange={(e) => changeSound(key, e.target.value as any)}
                              className="appearance-none bg-white border border-gray-200 text-xs rounded-lg py-1.5 pr-2 pl-6 text-gray-600 focus:outline-none focus:border-emerald-500"
                            >
                              <option value="default">تنبيه بسيط</option>
                              <option value="adhan">صوت الأذان</option>
                            </select>
                            <Volume2 className="w-3 h-3 text-gray-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        )}
                        
                        <button 
                          onClick={() => toggleNotification(key)}
                          className={`w-12 h-7 rounded-full transition-colors duration-200 ease-in-out relative ${settings[key]?.enabled ? 'bg-emerald-500' : 'bg-gray-200'}`}
                        >
                          <div className={`w-5 h-5 bg-white rounded-full shadow-sm absolute top-1 transition-transform duration-200 ${settings[key]?.enabled ? 'left-1 translate-x-0' : 'right-1 translate-x-0'}`}></div>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
            
            <div className="p-4 bg-gray-50 text-center shrink-0">
              <button onClick={() => setShowSettings(false)} className="text-emerald-600 font-medium text-sm hover:underline">
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-slide-up {
          animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>
    </div>
  );
};