import React from 'react';
import { Coordinates } from '../types';
import { calculateQiblaHeading } from '../services/prayerService';
import { MapPin, Compass as CompassIcon } from 'lucide-react';

interface QiblaViewProps {
  coords: Coordinates | null;
}

export const QiblaView: React.FC<QiblaViewProps> = ({ coords }) => {
  if (!coords) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-gray-500">
        <CompassIcon className="w-16 h-16 mb-4 text-gray-300 animate-pulse" />
        <p className="font-medium">يرجى تفعيل الموقع لحساب القبلة.</p>
      </div>
    );
  }

  const qiblaDegree = calculateQiblaHeading(coords.latitude, coords.longitude);

  return (
    <div className="flex flex-col items-center justify-center pt-12 px-4 animate-fade-in w-full">
      
      {/* Compass Container */}
      <div className="relative w-80 h-80 mb-10">
        
        {/* Outer Ring / Bezel */}
        <div className="absolute inset-0 rounded-full border-[8px] border-white shadow-[0_0_40px_rgba(0,0,0,0.1)] bg-gray-50"></div>
        
        {/* Rotating Dial (North Card) */}
        <div 
            className="absolute inset-3 rounded-full transition-transform duration-1000 cubic-bezier(0.34, 1.56, 0.64, 1)"
            style={{ transform: `rotate(${-qiblaDegree}deg)` }}
        >
            {/* Inner Gradient */}
            <div className="absolute inset-0 rounded-full bg-white shadow-inner border border-gray-100"></div>

            {/* Degree Ticks */}
            {[...Array(72)].map((_, i) => (
                <div 
                    key={i}
                    className={`absolute top-0 left-1/2 -translate-x-1/2 origin-bottom h-[50%] pointer-events-none
                      ${i % 18 === 0 ? 'w-0.5 text-gray-300 z-10' : 'w-[1px] text-gray-200'}
                    `}
                    style={{ transform: `rotate(${i * 5}deg)` }}
                >
                    <div className={`w-full ${i % 18 === 0 ? 'h-4' : 'h-2'} bg-current`}></div>
                </div>
            ))}

            {/* Cardinal Points */}
            <div className="absolute inset-8 pointer-events-none">
                <span className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 font-bold text-red-500 text-xl tracking-widest">N</span>
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1 font-bold text-gray-400 text-xl tracking-widest">S</span>
                <span className="absolute top-1/2 right-0 translate-x-1 -translate-y-1/2 font-bold text-gray-400 text-xl tracking-widest">E</span>
                <span className="absolute top-1/2 left-0 -translate-x-1 -translate-y-1/2 font-bold text-gray-400 text-xl tracking-widest">W</span>
            </div>
        </div>

        {/* Center Stack */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            
            {/* Kaaba Pointer (Always UP) */}
            <div className="absolute top-8 animate-bounce-slow z-20 flex flex-col items-center">
                {/* Kaaba Icon */}
                <div className="w-10 h-10 bg-black rounded-[4px] shadow-lg flex items-center justify-center relative mb-1 border border-gray-700">
                    <div className="w-full h-[3px] bg-gold-500 absolute top-2.5"></div>
                </div>
                {/* Pointer Triangle */}
                <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[10px] border-b-emerald-600"></div>
            </div>

            {/* Center Pin */}
            <div className="w-4 h-4 bg-emerald-600 rounded-full border-[3px] border-white shadow-md z-30 relative">
               <div className="absolute inset-0 rounded-full bg-black/10"></div>
            </div>
            
            {/* The Needle Line */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[3px] h-32 bg-gradient-to-t from-transparent via-emerald-500 to-emerald-600 rounded-full -mt-10 opacity-50"></div>
        </div>
        
      </div>

      {/* Info Text */}
      <div className="text-center space-y-3 relative z-10">
        <div className="inline-flex items-center gap-3 bg-white pl-6 pr-2 py-2 rounded-full border border-gray-100 shadow-sm">
           <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
             <MapPin className="w-4 h-4" />
           </div>
           <div className="text-right">
             <span className="block text-xs text-gray-400 font-medium">زاوية القبلة</span>
             <div className="flex items-center gap-1" dir="ltr">
                <span className="text-emerald-900 font-bold text-lg">{qiblaDegree}°</span>
                <span className="text-emerald-700 text-xs">N</span>
             </div>
           </div>
        </div>

        <div>
          <h2 className="text-xl font-bold text-gray-800">اتجاه القبلة</h2>
          <p className="text-gray-400 text-xs mt-1 max-w-[250px] mx-auto leading-relaxed">
            قم بتدوير هاتفك حتى يتطابق حرف <span className="text-red-500 font-bold">N</span> مع الشمال الحقيقي.
          </p>
        </div>
      </div>

      <style>{`
        @keyframes bounce-slow {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-4px); }
        }
        .animate-bounce-slow {
            animation: bounce-slow 3s infinite ease-in-out;
        }
      `}</style>
    </div>
  );
};